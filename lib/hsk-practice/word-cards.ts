// 단어 카드 뽑기 — 공용 상수(클라이언트·서버 모두 사용, 순수 값만)
export const CARD_PULL_COST = 20
/** 등급 확률: 신조어(热词) 카드 = 일반 80%, 성어 카드 = 희귀 20% */
export const IDIOM_RATE = 0.2

export type CardKind = 'trend' | 'idiom'

export interface OwnedCard {
  key: string
  kind: CardKind
  count: number
  firstAt: string
}

// 오늘의 목표 연속 달성 보상 (꾸미기 아이템 코드 = reward_items.code)
export const STREAK_MILESTONES: { days: number; code: string; label: string; icon: string }[] = [
  { days: 3, code: 'sticker_fire', label: '불타는 스티커', icon: '🔥' },
  { days: 7, code: 'theme_lantern', label: '홍등 테마', icon: '🏮' },
  { days: 14, code: 'sound_guzheng', label: '古筝 사운드팩', icon: '🎼' },
  { days: 30, code: 'avatar_immortal', label: '신선 误 아바타', icon: '✨' },
]
/** 이미 가진 아이템이면 대신 주는 보석 */
export const STREAK_DUP_COINS = 50

/** 연속 달성일 — 보너스(셋 다 채움) 받은 날짜 목록에서, 오늘(또는 어제)부터 거꾸로 이어진 일수 */
export function goalStreak(bonusDates: string[], today: string): number {
  const set = new Set(bonusDates)
  const day = (d: string, back: number) => new Date(Date.parse(`${d}T00:00:00Z`) - back * 86_400_000).toISOString().slice(0, 10)
  let start = set.has(today) ? today : day(today, 1)
  let n = 0
  while (set.has(start)) {
    n++
    start = day(start, 1)
  }
  return n
}
