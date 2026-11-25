import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase'
import { notifyAdminTelegram } from '@/lib/telegram'

export const runtime = 'nodejs'

// 회원가입 직후 화면이 부른다 → 운영자 텔레그램에 '새 가입' 알림.
// 아무나 부를 수 있으니, 정말 방금(10분 안) 만들어진 계정일 때만 한 번 보낸다.
const sent = new Set<string>()

export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { userId?: unknown }
  const id = typeof b.userId === 'string' ? b.userId : ''
  if (!/^[0-9a-f-]{36}$/.test(id) || sent.has(id)) return NextResponse.json({ ok: true })
  try {
    const { data } = await createAdminClient().auth.admin.getUserById(id)
    const u = data?.user
    if (u && Date.now() - new Date(u.created_at).getTime() < 10 * 60 * 1000) {
      sent.add(id)
      const name = (u.user_metadata?.name as string | undefined)?.trim() || '(이름 없음)'
      await notifyAdminTelegram(`🙋 새 가입 — ${name} (${u.email ?? '-'})`, '/hsk-admin')
    }
  } catch (e) {
    console.error('[api/auth/signed-up]', e)
  }
  return NextResponse.json({ ok: true })
}
