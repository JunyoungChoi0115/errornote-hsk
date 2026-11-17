import { NextResponse } from 'next/server'
import { requireAuth, AuthError } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase'
import { createInAppNotification } from '@/lib/in-app-notifications'

export const runtime = 'nodejs'

function fail(err: unknown) {
  if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status })
  return NextResponse.json({ error: '인증 확인 실패' }, { status: 500 })
}

async function names(ids: string[]) {
  if (!ids.length) return new Map<string, string>()
  const { data } = await createAdminClient().from('profiles').select('id, name').in('id', ids)
  return new Map(((data ?? []) as { id: string; name: string | null }[]).map((p) => [p.id, (p.name ?? '').trim() || '이름 없음']))
}

/**
 * GET — 내가 요청한 검토(mine) + 나에게 온 검토(toMe).
 * ?sessionId= 를 주면 그 작문을 보낼 수 있는 검토자(반 교수님 + 같은 반 친구)도 함께.
 */
export async function GET(req: Request) {
  let auth
  try {
    auth = await requireAuth()
  } catch (err) {
    return fail(err)
  }
  const admin = createAdminClient()
  const url = new URL(req.url)
  const sessionId = url.searchParams.get('sessionId')

  const [{ data: mine }, { data: toMe }] = await Promise.all([
    admin.from('writing_reviews').select('id, session_id, reviewer_id, reviewer_kind, status, created_at, reviewed_at').eq('student_id', auth.userId).order('created_at', { ascending: false }).limit(50),
    admin.from('writing_reviews').select('id, session_id, student_id, reviewer_kind, status, created_at, reviewed_at, request_note').eq('reviewer_id', auth.userId).order('created_at', { ascending: false }).limit(100),
  ])
  const mineRows = (mine ?? []) as { id: string; session_id: string; reviewer_id: string; reviewer_kind: string; status: string; created_at: string; reviewed_at: string | null }[]
  const toMeRows = (toMe ?? []) as { id: string; session_id: string; student_id: string; reviewer_kind: string; status: string; created_at: string; reviewed_at: string | null; request_note: string | null }[]

  // 첫머리 미리보기용 작문 앞부분
  const sids = [...new Set([...mineRows, ...toMeRows].map((r) => r.session_id))]
  const { data: sess } = sids.length ? await admin.from('sessions').select('id, draft_text').in('id', sids) : { data: [] }
  const preview = new Map(((sess ?? []) as { id: string; draft_text: string | null }[]).map((s) => [s.id, (s.draft_text ?? '').slice(0, 60)]))
  const nm = await names([...new Set([...mineRows.map((r) => r.reviewer_id), ...toMeRows.map((r) => r.student_id)])])

  let reviewers: { id: string; name: string; kind: 'professor' | 'peer' }[] | undefined
  if (sessionId) {
    const { data: s } = await admin.from('sessions').select('id, student_id, class_id').eq('id', sessionId).maybeSingle()
    if (s && s.student_id === auth.userId) {
      const { data: cls } = await admin.from('classes').select('id, professor_id').eq('id', s.class_id).maybeSingle()
      const { data: mates } = await admin.from('enrollments').select('student_id').eq('class_id', s.class_id)
      const mateIds = ((mates ?? []) as { student_id: string }[]).map((m) => m.student_id).filter((id) => id !== auth.userId)
      const profId = (cls as { professor_id?: string } | null)?.professor_id
      const nm2 = await names([...(profId ? [profId] : []), ...mateIds])
      reviewers = [
        ...(profId ? [{ id: profId, name: nm2.get(profId) ?? '교수님', kind: 'professor' as const }] : []),
        ...mateIds.map((id) => ({ id, name: nm2.get(id) ?? '친구', kind: 'peer' as const })).sort((a, b) => a.name.localeCompare(b.name, 'ko')),
      ]
    } else reviewers = []
  }

  return NextResponse.json({
    role: auth.role,
    mine: mineRows.map((r) => ({ ...r, reviewerName: nm.get(r.reviewer_id) ?? '', preview: preview.get(r.session_id) ?? '' })),
    toMe: toMeRows.map((r) => ({ ...r, studentName: nm.get(r.student_id) ?? '', preview: preview.get(r.session_id) ?? '' })),
    ...(reviewers ? { reviewers } : {}),
  })
}

/** POST — 검토 요청. body: { sessionId, reviewerId, note? } */
export async function POST(req: Request) {
  let auth
  try {
    auth = await requireAuth()
  } catch (err) {
    return fail(err)
  }
  const b = (await req.json().catch(() => ({}))) as { sessionId?: unknown; reviewerId?: unknown; note?: unknown }
  const sessionId = typeof b.sessionId === 'string' ? b.sessionId : ''
  const reviewerId = typeof b.reviewerId === 'string' ? b.reviewerId : ''
  const note = typeof b.note === 'string' ? b.note.trim().slice(0, 300) : ''
  if (!sessionId || !reviewerId) return NextResponse.json({ error: '검토할 글과 검토자를 골라 주세요.' }, { status: 400 })

  const admin = createAdminClient()
  const { data: s } = await admin.from('sessions').select('id, student_id, class_id').eq('id', sessionId).maybeSingle()
  if (!s || s.student_id !== auth.userId) return NextResponse.json({ error: '내 작문만 검토를 요청할 수 있어요.' }, { status: 403 })

  // 검토자는 그 반 교수님이거나 같은 반 친구여야 한다
  const { data: cls } = await admin.from('classes').select('professor_id, name').eq('id', s.class_id).maybeSingle()
  let kind: 'professor' | 'peer' | null = null
  if (cls && (cls as { professor_id: string }).professor_id === reviewerId) kind = 'professor'
  else if (reviewerId !== auth.userId) {
    const { data: e } = await admin.from('enrollments').select('student_id').eq('class_id', s.class_id).eq('student_id', reviewerId).maybeSingle()
    if (e) kind = 'peer'
  }
  if (!kind) return NextResponse.json({ error: '같은 반 교수님이나 친구에게만 요청할 수 있어요.' }, { status: 403 })

  const { data: dup } = await admin.from('writing_reviews').select('id').eq('session_id', sessionId).eq('reviewer_id', reviewerId).eq('status', 'requested').maybeSingle()
  if (dup) return NextResponse.json({ ok: true, id: (dup as { id: string }).id, already: true })

  const { data, error } = await admin
    .from('writing_reviews')
    .insert({ session_id: sessionId, student_id: auth.userId, class_id: s.class_id, reviewer_id: reviewerId, reviewer_kind: kind, request_note: note || null })
    .select('id')
    .single()
  if (error || !data) {
    console.error('[api/writing-reviews POST]', error)
    return NextResponse.json({ error: '요청하지 못했어요.' }, { status: 500 })
  }
  try {
    const { data: me } = await admin.from('profiles').select('name').eq('id', auth.userId).maybeSingle()
    await createInAppNotification(admin, {
      userId: reviewerId,
      type: 'writing_review_request',
      title: `✍️ ${(me as { name?: string | null } | null)?.name || '학생'}의 작문 검토 요청`,
      body: note ? `"${note.slice(0, 80)}"` : `${(cls as { name?: string } | null)?.name ?? ''} · 오류 표시를 확인하고 고쳐 주세요`,
      linkUrl: `/writing-review/${data.id}`,
      payload: { reviewId: data.id },
    })
  } catch (e) {
    console.error('[api/writing-reviews notify]', e)
  }
  return NextResponse.json({ ok: true, id: data.id })
}
