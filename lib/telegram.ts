// 운영자 텔레그램 알림 — 봇이 운영자 채팅방으로 메시지를 보낸다.
// 환경변수 TELEGRAM_BOT_TOKEN · TELEGRAM_CHAT_ID 가 없으면 아무것도 하지 않는다(사이트 동작에는 영향 없음).
// 알림이 실패해도 본래 요청은 막지 않는다.

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://errornote-hsk.vercel.app'

export function telegramConfigured(): boolean {
  return !!process.env.TELEGRAM_BOT_TOKEN && !!process.env.TELEGRAM_CHAT_ID
}

/** 운영자에게 텔레그램 메시지. path 를 주면 사이트 링크를 붙인다. */
export async function notifyAdminTelegram(text: string, path?: string): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN
  const chat = process.env.TELEGRAM_CHAT_ID
  if (!token || !chat) return
  const body = path ? `${text}\n${APP_URL}${path}` : text
  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chat, text: body.slice(0, 3900), disable_web_page_preview: true }),
      signal: AbortSignal.timeout(5000),
    })
  } catch (e) {
    console.error('[telegram]', e)
  }
}

/** 설정 도우미: 봇에게 말을 건 채팅방 목록(채팅 ID 찾기용) */
export async function telegramRecentChats(): Promise<{ id: number; name: string }[]> {
  const token = process.env.TELEGRAM_BOT_TOKEN
  if (!token) return []
  const r = await fetch(`https://api.telegram.org/bot${token}/getUpdates`, { signal: AbortSignal.timeout(5000) })
  const j = (await r.json().catch(() => ({}))) as { result?: Array<{ message?: { chat?: { id: number; first_name?: string; username?: string; title?: string } } }> }
  const seen = new Map<number, string>()
  for (const u of j.result ?? []) {
    const c = u.message?.chat
    if (c) seen.set(c.id, c.title || c.username || c.first_name || String(c.id))
  }
  return [...seen].map(([id, name]) => ({ id, name }))
}
