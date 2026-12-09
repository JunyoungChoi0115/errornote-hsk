import { NextResponse } from 'next/server'
import { createAdminClient, createServerClient } from '@/lib/supabase'
import { getCurrentUser } from '@/lib/auth'
import { ROLE_COOKIE, roleCookieOptions } from '@/lib/role-cookie'
import { GUEST_DAILY_LIMIT, GUEST_EMAIL_DOMAIN, GUEST_NAME_PREFIX, GUEST_TTL_MS, isGuestLoginEnabled } from '@/lib/guest'
import { deleteGuests } from '@/lib/guest-cleanup'

export const runtime = 'nodejs'

function fail(code: string, status: number) {
  return NextResponse.json({ error: code }, { status })
}

/** 임시 학생 계정을 만들고 바로 로그인시킨다. GET 이 아니라 POST — 링크 미리보기가 계정을 만들지 않게. */
export async function POST(req: Request) {
  if (!isGuestLoginEnabled()) return fail('disabled', 403)

  // 다른 사이트에서 몰래 호출해 게스트로 로그인시키는 것을 막는다
  const origin = req.headers.get('origin')
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host')
  if (!origin || new URL(origin).host !== host) return fail('bad_origin', 403)

  // 이미 로그인한 사람(본인 계정 포함)은 그대로 둔다
  if (await getCurrentUser()) return NextResponse.json({ ok: true })

  // 새 게스트가 들어올 때 만료된 계정을 조금씩 정리한다(실패해도 입장은 계속)
  await deleteGuests({ expiredOnly: true, max: 10 }).catch((e) => console.error('[api/auth/guest] cleanup', e))

  try {
    const admin = createAdminClient()
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
    const { count, error: countError } = await admin
      .from('profiles')
      .select('id', { count: 'exact', head: true })
      .like('name', `${GUEST_NAME_PREFIX}%`)
      .gte('created_at', since)
    if (countError) throw countError
    if ((count ?? 0) >= GUEST_DAILY_LIMIT) return fail('limit', 429)

    const id = crypto.randomUUID()
    const email = `guest-${id}@${GUEST_EMAIL_DOMAIN}`
    const password = `${crypto.randomUUID()}Aa1!` // 어디에도 저장·노출하지 않는다
    const name = `${GUEST_NAME_PREFIX}${id.slice(0, 4)}`

    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { name, role: 'student' },
      app_metadata: { guest_expires_at: new Date(Date.now() + GUEST_TTL_MS).toISOString() },
    })
    if (error || !data.user) throw error ?? new Error('no user')

    // 트리거가 만든 프로필이 없을 때를 대비(콜백 라우트와 같은 방어)
    await admin
      .from('profiles')
      .upsert({ id: data.user.id, role: 'student', name }, { onConflict: 'id', ignoreDuplicates: true })

    const { error: signInError } = await createServerClient().auth.signInWithPassword({ email, password })
    if (signInError) throw signInError

    const res = NextResponse.json({ ok: true })
    res.cookies.set(ROLE_COOKIE, 'student', roleCookieOptions())
    return res
  } catch (err) {
    console.error('[api/auth/guest]', err)
    return fail('failed', 500)
  }
}
