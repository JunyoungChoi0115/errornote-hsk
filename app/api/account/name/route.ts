import { NextResponse } from 'next/server'
import { requireAuth, AuthError } from '@/lib/auth'
import { guestBlockedResponse, isGuestEmail } from '@/lib/guest'
import { createAdminClient } from '@/lib/supabase'

export const runtime = 'nodejs'

/** 내 이름 바꾸기 — 교수님·운영자 화면에 보이는 이름. body: { name } (1~30자) */
export async function PATCH(req: Request) {
  let auth
  try {
    auth = await requireAuth()
  } catch (err) {
    if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status })
    return NextResponse.json({ error: '인증 확인 실패' }, { status: 500 })
  }
  if (isGuestEmail(auth.email)) return guestBlockedResponse()
  const body = (await req.json().catch(() => ({}))) as { name?: unknown }
  const name = typeof body.name === 'string' ? body.name.replace(/\s+/g, ' ').trim() : ''
  if (!name) return NextResponse.json({ error: '이름을 입력해 주세요.' }, { status: 400 })
  if (name.length > 30) return NextResponse.json({ error: '이름은 30자까지 쓸 수 있어요.' }, { status: 400 })
  // 역할 등 다른 열은 건드리지 않도록 서버 권한으로 이름만 바꾼다
  const { error } = await createAdminClient().from('profiles').update({ name }).eq('id', auth.userId)
  if (error) {
    console.error('[api/account/name]', error)
    return NextResponse.json({ error: '저장하지 못했어요.' }, { status: 500 })
  }
  return NextResponse.json({ ok: true, name })
}
