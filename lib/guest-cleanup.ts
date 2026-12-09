// 게스트 계정 삭제(서버 전용). 대상은 게스트 이메일 도메인으로만 고른다 — 이름은 보지 않는다.
// 계정을 지우면 연결된 학습 기록은 DB 의 on delete cascade 로 함께 지워진다.
import { createAdminClient } from './supabase'
import { isGuestEmail, isGuestExpired } from './guest'

export interface GuestCleanupResult {
  deleted: string[]
  failed: number
}

/** expiredOnly: 12시간이 지난 게스트만. max: 한 번에 지울 최대 수 */
export async function deleteGuests({ expiredOnly, max = Infinity }: { expiredOnly: boolean; max?: number }): Promise<GuestCleanupResult> {
  const admin = createAdminClient()
  const targets: string[] = []
  // 먼저 대상을 모두 모은 뒤 지운다(지우면서 페이지를 넘기면 건너뛰는 계정이 생긴다)
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 })
    if (error) throw error
    for (const u of data.users) {
      if (isGuestEmail(u.email) && (!expiredOnly || isGuestExpired(u.created_at))) targets.push(u.id)
    }
    if (data.users.length < 1000) break
  }

  const result: GuestCleanupResult = { deleted: [], failed: 0 }
  for (const id of targets.slice(0, max)) {
    const { error } = await admin.auth.admin.deleteUser(id)
    if (error) {
      console.error('[guest-cleanup]', id, error.message)
      result.failed++
    } else result.deleted.push(id)
  }
  return result
}
