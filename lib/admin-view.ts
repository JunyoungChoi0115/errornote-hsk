// 운영자 보기 코드 — 숨긴 기능은 운영자라도 이 코드를 넣어 '운영자 보기'를 켠 브라우저에서만 보인다.
// 코드는 소금+SHA-256 해시로 admin_settings 에 두고, 쿠키에는 (사용자 id + 해시)로 만든 서명만 둔다.
// 코드를 바꾸면 기존 쿠키는 모두 무효가 된다. (새 파일: lib/ 기존 로직은 건드리지 않는다)
import { createHash, randomBytes, timingSafeEqual } from 'crypto'
import { cache } from 'react'
import { cookies } from 'next/headers'
import { createAdminClient } from '@/lib/supabase'

export const ADMIN_VIEW_COOKIE = 'en_admin_view'
const KEY = 'admin_view_code'

const sha = (s: string) => createHash('sha256').update(s).digest('hex')

export const getStoredCode = cache(async (): Promise<string | null> => {
  try {
    const { data } = await createAdminClient().from('admin_settings').select('value').eq('key', KEY).maybeSingle()
    return (data as { value: string } | null)?.value ?? null
  } catch {
    return null
  }
})

export function hashCode(code: string): string {
  const salt = randomBytes(12).toString('hex')
  return `${salt}:${sha(salt + code)}`
}

export function codeMatches(stored: string, code: string): boolean {
  const [salt, h] = stored.split(':')
  if (!salt || !h) return false
  const a = Buffer.from(sha(salt + code))
  const b = Buffer.from(h)
  return a.length === b.length && timingSafeEqual(a, b)
}

export function viewToken(userId: string, stored: string): string {
  return sha(`${userId}|${stored}|admin-view`)
}

/** 지금 요청의 브라우저가 '운영자 보기'를 켰는지 (운영자 여부는 따로 확인) */
export async function adminViewUnlocked(userId: string): Promise<boolean> {
  const stored = await getStoredCode()
  if (!stored) return false
  const jar = await cookies()
  const v = jar.get(ADMIN_VIEW_COOKIE)?.value
  if (!v) return false
  const want = Buffer.from(viewToken(userId, stored))
  const got = Buffer.from(v)
  return want.length === got.length && timingSafeEqual(want, got)
}
