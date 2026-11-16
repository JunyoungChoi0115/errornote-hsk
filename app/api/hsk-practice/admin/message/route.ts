import { NextResponse } from 'next/server'
import { requireAuth, AuthError } from '@/lib/auth'
import { createAdminClient, createServerClient } from '@/lib/supabase'
import type { Json } from '@/types/database'

export const runtime = 'nodejs'

/**
 * 운영자 → 사용자 쪽지. 받는 사람의 알림함(🔔)과 홈 맨 위에 '운영자 쪽지'로 뜬다.
 * body: { userIds: string[], title?: string, body: string, link?: string }  (link 는 사이트 안 경로만)
 */
export async function POST(req: Request) {
  let auth
  try {
    auth = await requireAuth()
  } catch (err) {
    if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status })
    return NextResponse.json({ error: '인증 확인 실패' }, { status: 500 })
  }
  const { data: me } = await createServerClient().from('hsk_admins').select('user_id').eq('user_id', auth.userId).maybeSingle()
  if (!me) return NextResponse.json({ error: '운영자만 보낼 수 있어요' }, { status: 403 })

  const b = (await req.json().catch(() => ({}))) as { userIds?: unknown; title?: unknown; body?: unknown; link?: unknown }
  const ids = Array.isArray(b.userIds) ? [...new Set(b.userIds.filter((x): x is string => typeof x === 'string'))].slice(0, 1000) : []
  const title = typeof b.title === 'string' ? b.title.trim().slice(0, 60) : ''
  const text = typeof b.body === 'string' ? b.body.trim().slice(0, 1000) : ''
  const link = typeof b.link === 'string' && /^\/[A-Za-z0-9/_\-?=&#.]*$/.test(b.link.trim()) ? b.link.trim() : null
  if (!ids.length) return NextResponse.json({ error: '받는 사람을 골라 주세요.' }, { status: 400 })
  if (!text) return NextResponse.json({ error: '쪽지 내용을 써 주세요.' }, { status: 400 })

  const admin = createAdminClient()
  const rows = ids.map((id) => ({
    user_id: id,
    type: 'admin_message',
    title: `📮 운영자 쪽지${title ? ` · ${title}` : ''}`,
    body: text,
    link_url: link,
    payload: { from: 'admin', sender: auth.userId } as unknown as Json,
  }))
  const { error } = await admin.from('in_app_notifications').insert(rows)
  if (error) {
    console.error('[api/hsk-practice/admin/message]', error)
    return NextResponse.json({ error: '보내지 못했어요.' }, { status: 500 })
  }
  return NextResponse.json({ ok: true, sent: rows.length })
}
