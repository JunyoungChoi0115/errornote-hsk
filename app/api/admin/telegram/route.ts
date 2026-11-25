import { NextResponse } from 'next/server'
import { requireAuth, AuthError } from '@/lib/auth'
import { createServerClient } from '@/lib/supabase'
import { notifyAdminTelegram, telegramConfigured, telegramRecentChats } from '@/lib/telegram'

export const runtime = 'nodejs'

/**
 * 운영자 전용 텔레그램 설정 도우미.
 * GET  — 설정 상태 + (토큰만 있을 때) 봇에게 말을 건 채팅방의 채팅 ID 목록
 * POST — 시험 메시지 보내기
 */
async function adminOnly() {
  const auth = await requireAuth()
  const { data } = await createServerClient().from('hsk_admins').select('user_id').eq('user_id', auth.userId).maybeSingle()
  if (!data) throw new AuthError('운영자만 쓸 수 있어요.', 403)
  return auth
}

export async function GET() {
  try {
    await adminOnly()
  } catch (err) {
    if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status })
    return NextResponse.json({ error: '인증 확인 실패' }, { status: 500 })
  }
  const hasToken = !!process.env.TELEGRAM_BOT_TOKEN
  const chats = hasToken ? await telegramRecentChats().catch(() => []) : []
  return NextResponse.json({ hasToken, hasChat: !!process.env.TELEGRAM_CHAT_ID, ready: telegramConfigured(), chats })
}

export async function POST() {
  try {
    await adminOnly()
  } catch (err) {
    if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status })
    return NextResponse.json({ error: '인증 확인 실패' }, { status: 500 })
  }
  if (!telegramConfigured()) return NextResponse.json({ error: '아직 TELEGRAM_BOT_TOKEN · TELEGRAM_CHAT_ID 가 설정되지 않았어요.' }, { status: 400 })
  await notifyAdminTelegram('✅ errornote 텔레그램 알림이 연결됐어요.', '/hsk-admin')
  return NextResponse.json({ ok: true })
}
