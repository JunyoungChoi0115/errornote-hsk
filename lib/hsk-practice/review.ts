// 오답 간격 복습 — 틀린 문제를 1일·3일·7일·14일 뒤에 다시 낸다.
// 맞히면 다음 간격으로, 또 틀리면 처음(내일)부터. 4번 연속 맞히면 '졸업'.
// 상태는 hsk_progress.data.review 에 { s: 단계, due: 'YYYY-MM-DD' } 로 저장(기기 간 동기화).
import { todayStr } from './progress'

export const REVIEW_GAPS = [1, 3, 7, 14] as const
export const GRADUATED = REVIEW_GAPS.length

export interface ReviewRec {
  s: number
  due: string
}

export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00`)
  d.setDate(d.getDate() + n)
  return todayStr(d)
}

/** 아직 복습 기록이 없는 오답은 '틀린 날 + 1일'이 첫 복습일 */
export function reviewOf(rec: ReviewRec | undefined, wrongAt: string): ReviewRec {
  if (rec) return rec
  const day = wrongAt ? todayStr(new Date(wrongAt)) : todayStr()
  return { s: 0, due: addDays(day, REVIEW_GAPS[0]) }
}

export function isDue(r: ReviewRec, today = todayStr()): boolean {
  return r.s < GRADUATED && r.due <= today
}

export function gradeReview(r: ReviewRec, ok: boolean, today = todayStr()): ReviewRec {
  if (!ok) return { s: 0, due: addDays(today, REVIEW_GAPS[0]) }
  const s = r.s + 1
  return s >= GRADUATED ? { s, due: today } : { s, due: addDays(today, REVIEW_GAPS[s]) }
}
