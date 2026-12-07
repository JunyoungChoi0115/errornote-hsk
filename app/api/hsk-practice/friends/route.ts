import { NextResponse } from 'next/server'
import { requireAuth, AuthError } from '@/lib/auth'
import { guestBlockedResponse, isGuestEmail } from '@/lib/guest'
import { createServerClient } from '@/lib/supabase'

export const runtime = 'nodejs'

function authFail(err: unknown) {
  if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status })
  return NextResponse.json({ error: '인증 확인 실패' }, { status: 500 })
}

function friendError(message: string) {
  if (/code_not_found/.test(message)) return '그 코드를 가진 친구를 찾지 못했어요.'
  if (/self/.test(message)) return '내 코드는 추가할 수 없어요.'
  if (/relation|does not exist|schema cache|PGRST20/i.test(message))
    return '친구 기능용 DB가 아직 준비되지 않았어요. 마이그레이션을 적용해 주세요.'
  return '처리하지 못했어요. 잠시 후 다시 시도해 주세요.'
}

/** 나 + 친구들의 공개 통계 */
export async function GET() {
  let auth
  try {
    auth = await requireAuth()
  } catch (err) {
    return authFail(err)
  }
  const supabase = createServerClient()
  // RLS: 내 행 + 친구 행만 보인다
  const { data, error } = await supabase.from('friend_stats').select('*')
  if (error) return NextResponse.json({ error: friendError(error.message) }, { status: 500 })
  return NextResponse.json({ me: auth.userId, rows: data ?? [] })
}

/**
 * body.action
 *  - add    { code }  친구 코드로 추가
 *  - remove { id }    친구 삭제
 *  - leave            친구 비교 끄기(내 통계·관계 삭제)
 */
export async function POST(req: Request) {
  let auth
  try {
    auth = await requireAuth()
  } catch (err) {
    return authFail(err)
  }
  let body: { action?: string; code?: string; id?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: '잘못된 JSON' }, { status: 400 })
  }
  const supabase = createServerClient()

  if (body.action === 'add') {
    if (isGuestEmail(auth.email)) return guestBlockedResponse()
    const code = String(body.code || '').trim()
    if (!/^[0-9A-Za-z]{6}$/.test(code)) return NextResponse.json({ error: '친구 코드는 6자리예요.' }, { status: 400 })
    const { data, error } = await supabase.rpc('add_friend_by_code', { p_code: code })
    if (error) return NextResponse.json({ error: friendError(error.message) }, { status: 400 })
    return NextResponse.json({ ok: true, nickname: data })
  }
  if (body.action === 'remove') {
    const id = String(body.id || '')
    if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: '잘못된 요청' }, { status: 400 })
    const { error } = await supabase.rpc('remove_friend', { p_friend: id })
    if (error) return NextResponse.json({ error: friendError(error.message) }, { status: 400 })
    return NextResponse.json({ ok: true })
  }
  if (body.action === 'leave') {
    const { error } = await supabase.rpc('leave_friends')
    if (error) return NextResponse.json({ error: friendError(error.message) }, { status: 400 })
    return NextResponse.json({ ok: true })
  }
  return NextResponse.json({ error: '알 수 없는 요청' }, { status: 400 })
}
