// 기능 공개 여부를 요청마다 한 번 계산 — 운영자 여부 + feature_flags 덮어쓰기.
// (새 파일: lib/ 기존 로직은 건드리지 않는다)
import { cache } from 'react'
import { createServerClient } from '@/lib/supabase'
import { getCurrentUser } from '@/lib/auth'
import { adminViewUnlocked } from '@/lib/admin-view'
import { FEATURES, defaultVisibility, type FeatureVisibility } from '@/lib/features'

export interface FeatureAccess {
  isAdmin: boolean
  /** 운영자이면서 이 브라우저에서 코드를 넣어 '운영자 보기'를 켰는지 — 이때만 숨긴 기능이 보인다 */
  unlocked: boolean
  /** 이 사용자에게 숨겨야 할 경로 */
  hiddenRoutes: string[]
  /** 운영자만 보이는(일반 사용자에겐 숨겨진) 경로 — 운영자 화면에 '숨김' 표시용 */
  adminOnlyRoutes: string[]
  /** 숨긴 기능 키 */
  hiddenKeys: string[]
}

export const getVisibilityMap = cache(async (): Promise<Record<string, FeatureVisibility>> => {
  const map: Record<string, FeatureVisibility> = {}
  FEATURES.forEach((f) => (map[f.key] = defaultVisibility(f)))
  try {
    const { data } = await createServerClient().from('feature_flags').select('key, visibility')
    ;(data as { key: string; visibility: FeatureVisibility }[] | null)?.forEach((r) => {
      if (r.key in map && (r.visibility === 'on' || r.visibility === 'admin')) map[r.key] = r.visibility
    })
  } catch {
    /* 표가 없거나 읽기 실패 — 기본값 사용 */
  }
  return map
})

export const getFeatureAccess = cache(async (): Promise<FeatureAccess> => {
  const user = await getCurrentUser()
  const [vis, isAdmin] = await Promise.all([
    getVisibilityMap(),
    user
      ? createServerClient()
          .from('hsk_admins')
          .select('user_id')
          .eq('user_id', user.id)
          .maybeSingle()
          .then(({ data }) => !!data, () => false)
      : Promise.resolve(false),
  ])
  const unlocked = isAdmin && user ? await adminViewUnlocked(user.id).catch(() => false) : false
  const adminOnly = FEATURES.filter((f) => vis[f.key] === 'admin')
  const adminOnlyRoutes = adminOnly.flatMap((f) => f.routes)
  return {
    isAdmin,
    unlocked,
    adminOnlyRoutes,
    hiddenRoutes: unlocked ? [] : adminOnlyRoutes,
    hiddenKeys: unlocked ? [] : adminOnly.map((f) => f.key),
  }
})

/** 링크 목록에서 숨긴 기능 빼기 */
export function visibleLinks<T extends { href: string }>(links: T[], hiddenRoutes: string[]): T[] {
  return links.filter((l) => !hiddenRoutes.some((r) => l.href === r || l.href.startsWith(r + '/') || l.href.startsWith(r + '?')))
}
