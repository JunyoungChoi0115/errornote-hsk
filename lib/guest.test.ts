import { describe, it, expect } from 'vitest'
import { GUEST_EMAIL_DOMAIN, isGuestEmail } from './guest'

describe('isGuestEmail()', () => {
  it('게스트 도메인만 게스트로 본다', () => {
    expect(isGuestEmail(`guest-abc@${GUEST_EMAIL_DOMAIN}`)).toBe(true)
    expect(isGuestEmail('student@kyonggi.ac.kr')).toBe(false)
    expect(isGuestEmail(`x@${GUEST_EMAIL_DOMAIN}.example.com`)).toBe(false)
    expect(isGuestEmail(null)).toBe(false)
    expect(isGuestEmail(undefined)).toBe(false)
  })
})
