import { NextResponse } from 'next/server'
import { requireAuth, AuthError } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase'
import { createInAppNotification } from '@/lib/in-app-notifications'
import { REVIEW_STEP, REVIEW_SUBTYPES, type ReviewCard, type ReviewDetail } from '@/lib/writing-review'
import { RULE_STEP } from '@/lib/rule-analysis'
import type { Database, Json } from '@/types/database'

export const runtime = 'nodejs'

type Ctx = { params: Promise<{ id: string }> }
type Step = { step?: string; content?: string }
type CardRow = {
  id: string
  error_span: string
  error_type: 'vocab' | 'grammar'
  error_subtype: string | null
  correction: string | null
  explanation: string | null
  hsk_level: number | null
  cot_reasoning: Json
  created_at: string
}

function fail(err: unknown) {
  if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status })
  return NextResponse.json({ error: '인증 확인 실패' }, { status: 500 })
}

const steps = (j: Json): Step[] => (Array.isArray(j) ? (j as unknown as Step[]) : [])

function toCard(r: CardRow): ReviewCard {
  const st = steps(r.cot_reasoning)
  return {
    id: r.id,
    error_span: r.error_span,
    error_type: r.error_type,
    error_subtype: r.error_subtype,
    correction: r.correction,
    explanation: r.explanation,
    hsk_level: r.hsk_level,
    suspected: st.some((s) => s.step === RULE_STEP) && !st.some((s) => s.step === REVIEW_STEP),
    reviewedBy: st.find((s) => s.step === REVIEW_STEP)?.content ?? null,
  }
}

async function load(id: string, userId: string) {
  const admin = createAdminClient()
  const { data: r } = await admin.from('writing_reviews').select('*').eq('id', id).maybeSingle()
  if (!r) return null
  const viewer = r.reviewer_id === userId ? 'reviewer' : r.student_id === userId ? 'author' : null
  if (!viewer) return null
  return { admin, r, viewer: viewer as 'reviewer' | 'author' }
}

/** GET — 검토 화면에 필요한 것: 작문 원문, 그 작문의 오류 카드, 이름들 */
export async function GET(_req: Request, ctx: Ctx) {
  let auth
  try {
    auth = await requireAuth()
  } catch (err) {
    return fail(err)
  }
  const { id } = await ctx.params
  const got = await load(id, auth.userId)
  if (!got) return NextResponse.json({ error: '볼 수 없는 검토예요.' }, { status: 404 })
  const { admin, r, viewer } = got
  const [{ data: s }, { data: cards }, { data: people }, { data: cls }] = await Promise.all([
    admin.from('sessions').select('draft_text, chapter_number').eq('id', r.session_id).maybeSingle(),
    admin
      .from('error_cards')
      .select('id, error_span, error_type, error_subtype, correction, explanation, hsk_level, cot_reasoning, created_at')
      .eq('session_id', r.session_id)
      .order('created_at', { ascending: true }),
    admin.from('profiles').select('id, name').in('id', [r.student_id, r.reviewer_id]),
    r.class_id ? admin.from('classes').select('name').eq('id', r.class_id).maybeSingle() : Promise.resolve({ data: null }),
  ])
  const nm = new Map(((people ?? []) as { id: string; name: string | null }[]).map((p) => [p.id, (p.name ?? '').trim()]))
  const detail: ReviewDetail = {
    id: r.id,
    status: r.status,
    reviewer_kind: r.reviewer_kind,
    request_note: r.request_note,
    review_comment: r.review_comment,
    reviewed_at: r.reviewed_at,
    created_at: r.created_at,
    draft: (s as { draft_text?: string | null } | null)?.draft_text ?? '',
    chapter: (s as { chapter_number?: number } | null)?.chapter_number ?? 0,
    studentName: nm.get(r.student_id) || '이름 없음',
    reviewerName: nm.get(r.reviewer_id) || (r.reviewer_kind === 'professor' ? '교수님' : '친구'),
    className: (cls as { name?: string } | null)?.name ?? null,
    cards: ((cards ?? []) as CardRow[]).map(toCard),
    viewer,
  }
  return NextResponse.json({ review: detail })
}

type CardEdit = {
  id: string
  action: 'keep' | 'delete' | 'edit'
  error_span?: string
  error_subtype?: string
  correction?: string
  explanation?: string
}
type CardAdd = { error_span: string; error_subtype: string; correction: string; explanation: string; hsk_level?: number }

const clip = (v: unknown, n: number) => (typeof v === 'string' ? v.trim().slice(0, n) : '')

/**
 * PATCH — 검토 완료(검토자만). body: { cards: CardEdit[], added: CardAdd[], comment }
 * 의심 카드는 확정(keep)·수정(edit)·삭제(delete), 놓친 오류는 새 카드(added)로. 끝나면 학생에게 알림.
 */
export async function PATCH(req: Request, ctx: Ctx) {
  let auth
  try {
    auth = await requireAuth()
  } catch (err) {
    return fail(err)
  }
  const { id } = await ctx.params
  const got = await load(id, auth.userId)
  if (!got || got.viewer !== 'reviewer') return NextResponse.json({ error: '지정된 검토자만 검토할 수 있어요.' }, { status: 403 })
  const { admin, r } = got

  const b = (await req.json().catch(() => ({}))) as { cards?: unknown; added?: unknown; comment?: unknown }
  const edits = (Array.isArray(b.cards) ? b.cards : []).slice(0, 100) as CardEdit[]
  const added = (Array.isArray(b.added) ? b.added : []).slice(0, 50) as CardAdd[]
  const comment = clip(b.comment, 2000)

  const { data: me } = await admin.from('profiles').select('name').eq('id', auth.userId).maybeSingle()
  const who = `${r.reviewer_kind === 'professor' ? '교수' : '동료'} 확인 · ${((me as { name?: string | null } | null)?.name ?? '').trim() || '검토자'}`
  const typeOf = (sub: string) => REVIEW_SUBTYPES.find((x) => x.label === sub)?.type ?? 'grammar'

  // 이 작문의 카드만 손댈 수 있게
  const { data: own } = await admin.from('error_cards').select('id, cot_reasoning').eq('session_id', r.session_id)
  const ownMap = new Map(((own ?? []) as { id: string; cot_reasoning: Json }[]).map((c) => [c.id, c.cot_reasoning]))

  for (const e of edits) {
    if (!e || typeof e.id !== 'string' || !ownMap.has(e.id)) continue
    if (e.action === 'delete') {
      await admin.from('error_cards').delete().eq('id', e.id)
      continue
    }
    const prev = steps(ownMap.get(e.id) as Json).filter((s) => s.step !== REVIEW_STEP)
    const patch: Database['public']['Tables']['error_cards']['Update'] = { cot_reasoning: [{ step: REVIEW_STEP, content: who }, ...prev] as unknown as Json }
    if (e.action === 'edit') {
      const span = clip(e.error_span, 200)
      const sub = clip(e.error_subtype, 60)
      if (span) patch.error_span = span
      if (sub) {
        patch.error_subtype = sub
        patch.error_type = typeOf(sub) as 'grammar' | 'vocab'
      }
      patch.correction = clip(e.correction, 500) || null
      patch.explanation = clip(e.explanation, 1000) || null
    }
    await admin.from('error_cards').update(patch).eq('id', e.id)
  }

  // 놓친 오류 추가 — 화석화 횟수는 같은 유형의 기존 카드 수 + 1
  const s = (await admin.from('sessions').select('chapter_number').eq('id', r.session_id).maybeSingle()).data as { chapter_number?: number } | null
  for (const a of added) {
    const span = clip(a?.error_span, 200)
    const sub = clip(a?.error_subtype, 60)
    if (!span || !sub) continue
    const { count } = await admin.from('error_cards').select('id', { count: 'exact', head: true }).eq('student_id', r.student_id).eq('error_subtype', sub)
    await admin.from('error_cards').insert({
      session_id: r.session_id,
      student_id: r.student_id,
      chapter_number: s?.chapter_number ?? 0,
      error_span: span,
      error_type: typeOf(sub),
      error_subtype: sub,
      correction: clip(a.correction, 500) || null,
      explanation: clip(a.explanation, 1000) || null,
      cot_reasoning: [{ step: REVIEW_STEP, content: who.replace('확인', '추가') }] as unknown as Json,
      similar_example: null,
      hsk_level: typeof a.hsk_level === 'number' && a.hsk_level >= 1 && a.hsk_level <= 6 ? Math.round(a.hsk_level) : null,
      fossilization_count: (count ?? 0) + 1,
    })
  }

  const { count: left } = await admin.from('error_cards').select('id', { count: 'exact', head: true }).eq('session_id', r.session_id)
  await admin.from('sessions').update({ draft_error_count: left ?? 0 }).eq('id', r.session_id)
  const { error } = await admin
    .from('writing_reviews')
    .update({ status: 'reviewed', review_comment: comment || null, reviewed_at: new Date().toISOString() })
    .eq('id', id)
  if (error) {
    console.error('[api/writing-reviews PATCH]', error)
    return NextResponse.json({ error: '저장하지 못했어요.' }, { status: 500 })
  }
  try {
    await createInAppNotification(admin, {
      userId: r.student_id,
      type: 'writing_review_done',
      title: `✅ ${(me as { name?: string | null } | null)?.name || '검토자'}${r.reviewer_kind === 'professor' ? ' 교수님' : ''}이 작문을 검토했어요`,
      body: `오류 ${left ?? 0}개 확정${comment ? ` · "${comment.slice(0, 60)}"` : ''}`,
      linkUrl: `/writing-review/${id}`,
      payload: { reviewId: id },
    })
  } catch (e) {
    console.error('[api/writing-reviews notify]', e)
  }
  return NextResponse.json({ ok: true, cards: left ?? 0 })
}
