// 과제 제출 현황 표에 보일 수업 인원(교수님이 보내 준 명단). 사이트에 가입한 다른 사람은 표에 나오지 않는다.
// 이름은 사이트 프로필 이름과 똑같아야 맞춰진다(설정 › 내 이름).
export const CLASS_ROSTER: string[] = [
  '홍성준',
  '강예은',
  '김은정',
  '엄상용',
  '이서현',
  '이찬',
  '장수민',
  '최준영',
  '이아란',
  '하두진',
  '이선미',
  '이효은',
  '이영주',
]

/** 프로필 이름이 명단의 누구인지 — '경제학부/이아란', '이아란(2021…)', '이아란 경제학부'처럼 앞뒤에 다른 말이 붙어도 맞춘다 */
export function rosterNameOf(profileName: string | null | undefined): string | null {
  const raw = (profileName ?? '').trim()
  if (!raw) return null
  if (CLASS_ROSTER.includes(raw)) return raw
  const tokens = raw.split(/[\s/·,|()（）\[\]_-]+/).filter(Boolean)
  return CLASS_ROSTER.find((n) => tokens.includes(n)) ?? null
}
