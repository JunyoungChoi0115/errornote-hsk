import { describe, it, expect } from 'vitest'
import { GUEST_EMAIL_DOMAIN, isExpiredGuestClaims, isGuestEmail, isGuestExpired } from './guest'

describe('isGuestEmail()', () => {
  it('게스트 도메인만 게스트로 본다', () => {
    expect(isGuestEmail(`guest-abc@${GUEST_EMAIL_DOMAIN}`)).toBe(true)
    expect(isGuestEmail('student@kyonggi.ac.kr')).toBe(false)
    expect(isGuestEmail(`x@${GUEST_EMAIL_DOMAIN}.example.com`)).toBe(false)
    expect(isGuestEmail(null)).toBe(false)
    expect(isGuestEmail(undefined)).toBe(false)
  })
})

describe('게스트 12시간 만료', () => {
  const now = Date.parse('2026-12-08T12:00:00Z')

  it('생성 후 12시간부터 만료', () => {
    expect(isGuestExpired('2026-12-08T00:00:01Z', now)).toBe(false)
    expect(isGuestExpired('2026-12-08T00:00:00Z', now)).toBe(true)
    expect(isGuestExpired('', now)).toBe(false)
  })

  it('토큰의 만료 시각으로 판정하고, 없으면 만료로 보지 않는다', () => {
    const claims = (at: string) => ({ app_metadata: { guest_expires_at: at } })
    expect(isExpiredGuestClaims(claims('2026-12-08T11:59:59Z'), now)).toBe(true)
    expect(isExpiredGuestClaims(claims('2026-12-08T12:00:01Z'), now)).toBe(false)
    expect(isExpiredGuestClaims({ app_metadata: {} }, now)).toBe(false)
    expect(isExpiredGuestClaims(undefined, now)).toBe(false)
  })
})
