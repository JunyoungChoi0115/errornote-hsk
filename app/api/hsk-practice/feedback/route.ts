import { NextResponse } from 'next/server'
import { requireAuth, AuthError } from '@/lib/auth'
import { guestBlockedResponse, isGuestEmail } from '@/lib/guest'
import { createAdminClient, createServerClient } from '@/lib/supabase'
import { createInAppNotification } from '@/lib/in-app-notifications'
import { notifyAdminTelegram } from '@/lib/telegram'

export const runtime = 'nodejs'

function authFail(err: unknown) {
  if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status })
  return NextResponse.json({ error: '인증 확인 실패' }, { status: 500 })
}

const clip = (v: unknown) => (typeof v === 'string' ? v.trim().slice(0, 2000) : '')

/** 별점·의견 보내기 */
export async function POST(req: Request) {
  let auth
  try {
    auth = await requireAuth()
  } catch (err) {
    return authFail(err)
  }
  if (isGuestEmail(auth.email)) return guestBlockedResponse()
  let body: { rating?: unknown; pros?: unknown; cons?: unknown; suggestions?: unknown; kind?: unknown; category?: unknown; page?: unknown }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: '잘못된 JSON' }, { status: 400 })
  }
  // 홈 '?' 버튼 — 운영자에게 바로 건의(별점 없음). 운영자 알림함에도 넣는다.
  if (body.kind === 'suggest') {
    const text = clip(body.suggestions)
    if (!text) return NextResponse.json({ error: '건의할 내용을 적어 주세요.' }, { status: 400 })
    const category = typeof body.category === 'string' ? body.category.trim().slice(0, 20) : null
    const page = typeof body.page === 'string' ? body.page.trim().slice(0, 200) : null
    const { error } = await createServerClient().from('hsk_feedback').insert({
      user_id: auth.userId,
      email: auth.email,
      rating: null,
      kind: 'suggest',
      category,
      page,
      suggestions: text,
    })
    if (error) {
      console.error('[api/hsk-practice/feedback POST suggest]', error)
      return NextResponse.json({ error: '보내지 못했어요. 잠시 후 다시 시도해 주세요.' }, { status: 500 })
    }
    try {
      const admin = createAdminClient()
      const [{ data: admins }, { data: me }] = await Promise.all([
        admin.from('hsk_admins').select('user_id'),
        admin.from('profiles').select('name').eq('id', auth.userId).maybeSingle(),
      ])
      const who = ((me as { name?: string | null } | null)?.name ?? '').trim() || auth.email || '사용자'
      await notifyAdminTelegram(`💬 새 건의${category ? ` · ${category}` : ''} — ${who}${page ? ` (${page})` : ''}\n${text.slice(0, 1500)}`, '/hsk-admin?tab=feedback')
      for (const a of (admins ?? []) as { user_id: string }[]) {
        await createInAppNotification(admin, {
          userId: a.user_id,
          type: 'admin_suggestion',
          title: `💬 새 건의${category ? ` · ${category}` : ''} — ${who}`,
          body: text.slice(0, 120),
          linkUrl: '/hsk-admin?tab=feedback',
          payload: { page },
        })
      }
    } catch (e) {
      console.error('[api/hsk-practice/feedback notify]', e)
    }
    return NextResponse.json({ ok: true }, { status: 201 })
  }
  const rating = Number(body.rating)
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return NextResponse.json({ error: '별점을 선택해 주세요.' }, { status: 400 })
  }
  const supabase = createServerClient()
  const { error } = await supabase.from('hsk_feedback').insert({
    user_id: auth.userId,
    email: auth.email,
    rating,
    pros: clip(body.pros),
    cons: clip(body.cons),
    suggestions: clip(body.suggestions),
  })
  if (error) {
    console.error('[api/hsk-practice/feedback POST]', error)
    return NextResponse.json({ error: '전송에 실패했어요. 잠시 후 다시 시도해 주세요.' }, { status: 500 })
  }
  return NextResponse.json({ ok: true }, { status: 201 })
}

/** 운영자 전용: 모든 피드백 (RLS 가 hsk_admins 로 막는다) */
export async function GET() {
  try {
    await requireAuth()
  } catch (err) {
    return authFail(err)
  }
  const supabase = createServerClient()
  const { data, error } = await supabase
    .from('hsk_feedback')
    .select('id, email, rating, pros, cons, suggestions, kind, category, page, created_at')
    .order('created_at', { ascending: false })
    .limit(500)
  if (error) return NextResponse.json({ error: '피드백을 불러오지 못했어요' }, { status: 500 })
  return NextResponse.json({ items: data ?? [] })
}
