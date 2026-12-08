// QR 게스트 로그인 — 방문자마다 임시 학생 계정을 하나씩 만든다(계정을 같이 쓰지 않음).
// 게스트는 이메일 도메인으로 구분한다(.invalid 는 실제로 존재할 수 없는 도메인).

export const GUEST_EMAIL_DOMAIN = 'guest.errornote.invalid'
export const GUEST_NAME_PREFIX = '게스트-'
/** 24시간 동안 새로 만들 수 있는 게스트 계정 수(무한 생성 방지) */
export const GUEST_DAILY_LIMIT = 100

/** 게스트 계정이 유지되는 시간. 지나면 접속이 끊기고 계정·기록이 삭제된다. */
export const GUEST_TTL_HOURS = 12
export const GUEST_TTL_MS = GUEST_TTL_HOURS * 60 * 60 * 1000

/** 계정 생성 시각 기준 만료 여부(삭제 대상 판정) */
export function isGuestExpired(createdAt: string, now = Date.now()): boolean {
  const t = Date.parse(createdAt)
  return Number.isFinite(t) && now - t >= GUEST_TTL_MS
}

/**
 * 로그인 토큰(claims)이 만료된 게스트의 것인지. app_metadata 는 사용자가 고칠 수 없다.
 * 만료 시각이 없는 예전 게스트는 false — 정리 작업이 생성 시각으로 삭제한다.
 */
export function isExpiredGuestClaims(claims: unknown, now = Date.now()): boolean {
  const at = (claims as { app_metadata?: { guest_expires_at?: unknown } } | null | undefined)?.app_metadata?.guest_expires_at
  return typeof at === 'string' && Date.parse(at) <= now
}

/** Vercel 환경변수 GUEST_LOGIN=off 로 끌 수 있다 */
export function isGuestLoginEnabled(): boolean {
  return process.env.GUEST_LOGIN !== 'off'
}

export function isGuestEmail(email: string | null | undefined): boolean {
  return !!email && email.toLowerCase().endsWith(`@${GUEST_EMAIL_DOMAIN}`)
}

/** 다른 사람에게 영향을 주는 기능을 게스트가 호출했을 때의 응답 */
export function guestBlockedResponse(): Response {
  return Response.json(
    { error: '게스트 체험에서는 쓸 수 없어요. 가입하면 사용할 수 있어요.', code: 'guest_blocked' },
    { status: 403 },
  )
}
