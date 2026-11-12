import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { requireAuth, AuthError } from '@/lib/auth'
import { createAdminClient, createServerClient } from '@/lib/supabase'
import { ADMIN_VIEW_COOKIE, adminViewUnlocked, codeMatches, getStoredCode, hashCode, viewToken } from '@/lib/admin-view'

export const runtime = 'nodejs'

async function adminOnly() {
  let auth
  try {
    auth = await requireAuth()
  } catch (err) {
    if (err instanceof AuthError) return { res: NextResponse.json({ error: err.message }, { status: err.status }) }
    return { res: NextResponse.json({ error: '인증 확인 실패' }, { status: 500 }) }
  }
  const { data: me } = await createServerClient().from('hsk_admins').select('user_id').eq('user_id', auth.userId).maybeSingle()
  if (!me) return { res: NextResponse.json({ error: '운영자만 쓸 수 있어요' }, { status: 403 }) }
  return { userId: auth.userId }
}

const COOKIE_OPTS = { httpOnly: true, secure: true, sameSite: 'lax' as const, path: '/', maxAge: 60 * 60 * 24 * 30 }

/** 운영자 보기 상태: 코드가 정해져 있는지, 이 브라우저가 켜져 있는지 */
export async function GET() {
  const a = await adminOnly()
  if ('res' in a) return a.res
  const stored = await getStoredCode()
  return NextResponse.json({ hasCode: !!stored, unlocked: await adminViewUnlocked(a.userId) })
}

/**
 * action: 'unlock' {code} — 코드가 맞으면 이 브라우저에서 숨긴 기능 보이기
 *         'lock' — 다시 숨기기
 *         'set' {code, current?} — 코드 처음 정하기 / 바꾸기(지금 코드 필요). 바꾸면 다른 브라우저는 모두 잠김
 */
export async function POST(req: Request) {
  const a = await adminOnly()
  if ('res' in a) return a.res
  const body = (await req.json().catch(() => ({}))) as { action?: string; code?: string; current?: string }
  const jar = await cookies()
  const stored = await getStoredCode()

  if (body.action === 'lock') {
    jar.delete(ADMIN_VIEW_COOKIE)
    return NextResponse.json({ ok: true, unlocked: false })
  }

  if (body.action === 'unlock') {
    if (!stored) return NextResponse.json({ error: '아직 코드를 정하지 않았어요' }, { status: 400 })
    if (!body.code || !codeMatches(stored, body.code)) {
      await new Promise((r) => setTimeout(r, 600)) // 무작위 대입 늦추기
      return NextResponse.json({ error: '코드가 맞지 않아요' }, { status: 401 })
    }
    jar.set(ADMIN_VIEW_COOKIE, viewToken(a.userId, stored), COOKIE_OPTS)
    return NextResponse.json({ ok: true, unlocked: true })
  }

  if (body.action === 'set') {
    const code = (body.code ?? '').trim()
    if (code.length < 6) return NextResponse.json({ error: '코드는 6자 이상으로 정해 주세요' }, { status: 400 })
    if (stored && (!body.current || !codeMatches(stored, body.current))) {
      return NextResponse.json({ error: '지금 코드가 맞지 않아요' }, { status: 401 })
    }
    const value = hashCode(code)
    const { error } = await createAdminClient()
      .from('admin_settings')
      .upsert({ key: 'admin_view_code', value, updated_at: new Date().toISOString() })
    if (error) {
      console.error('[api/admin/view-code]', error)
      return NextResponse.json({ error: '저장하지 못했어요' }, { status: 500 })
    }
    jar.set(ADMIN_VIEW_COOKIE, viewToken(a.userId, value), COOKIE_OPTS)
    return NextResponse.json({ ok: true, unlocked: true, hasCode: true })
  }

  return NextResponse.json({ error: '잘못된 요청' }, { status: 400 })
}
