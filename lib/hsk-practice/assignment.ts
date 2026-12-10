// 교수자 HSK 문제 배포 — 서버(문항 선택·채점)와 클라이언트(문항 표시)가 함께 쓰는 순수 함수.
import { isRight } from './answer'
// 배포 세트는 문항 ID 만 저장하고, 보기 순서는 섞지 않는다(온라인·PDF·채점이 같은 순서).
import { INCLUDE_EXAM_ITEMS } from './constants'
import type { Question, QuestionBank, QuizItem, QuizMode } from './types'
import { show30, v30Allowed } from './v30'

/** 배포 가능한 유형(듣기는 종이·일괄 풀이에 맞지 않아 제외) */
export const ASSIGNABLE_MODES: QuizMode[] = [
  'read', 'fill', 'cloze', 'bing', 'order', 'build',
  'liang', 'qpass', 'gaishu', 'buyu', 'qtrans',
  'pandan', 'cunxian', 'yiwen', 'xingrong', 'chongdie', 'lihe', 'bei', 'ba',
  'buyu6', 'liandong', 'zhuwei', 'jianyu',
]

export type AssignLevel = 'all' | '4' | '5' | '6'

/** 출제 허용 문항(기출 포함 여부 설정 반영) */
export function isAllowedQuestion(q: Question, allow30: boolean = show30()) {
  return (INCLUDE_EXAM_ITEMS || (q.kind !== 'exam' && q.kind !== 'unmarked')) && v30Allowed(q, allow30)
}

/** id → 문항·유형 색인 */
export function indexBank(bank: QuestionBank): Map<string, { q: Question; mode: QuizMode }> {
  const m = new Map<string, { q: Question; mode: QuizMode }>()
  ;(Object.keys(bank) as QuizMode[]).forEach((mode) => bank[mode].forEach((q) => m.set(q.id, { q, mode })))
  return m
}

export function poolSize(bank: QuestionBank, modes: QuizMode[], level: AssignLevel, allow30: boolean = show30()): number {
  return modes
    .filter((m) => ASSIGNABLE_MODES.includes(m))
    .reduce((s, m) => s + (bank[m] || []).filter((q) => isAllowedQuestion(q, allow30) && (level === 'all' || q.lv === Number(level))).length, 0)
}

/** 고른 유형·급수에서 count 개를 무작위로 뽑고, 같은 지문 문항은 붙여 둔다 */
export function pickQuestionIds(bank: QuestionBank, modes: QuizMode[], level: AssignLevel, count: number, allow30: boolean = show30()): string[] {
  const pool = modes
    .filter((m) => ASSIGNABLE_MODES.includes(m))
    .flatMap((m) => (bank[m] || []).filter((q) => isAllowedQuestion(q, allow30) && (level === 'all' || q.lv === Number(level))))
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  const picked = pool.slice(0, Math.max(1, Math.min(count, 50)))
  const order: string[] = []
  const groups = new Map<string, Question[]>()
  picked.forEach((q) => {
    const key = q.passage ? `p:${q.passage}` : `q:${q.id}`
    if (!groups.has(key)) {
      groups.set(key, [])
      order.push(key)
    }
    groups.get(key)!.push(q)
  })
  return order.flatMap((k) => groups.get(k)!.map((q) => q.id))
}

/** 직접 고른 ID 검증 — 배포 가능한 유형·허용 문항만 남기고(중복 제거) 같은 지문 문항은 붙여 둔다 */
export function validateIds(bank: QuestionBank, ids: unknown[], max = 50, allow30: boolean = show30()): string[] {
  const idx = indexBank(bank)
  const seen = new Set<string>()
  const ok: Question[] = []
  ids.forEach((raw) => {
    if (typeof raw !== 'string' || seen.has(raw)) return
    const hit = idx.get(raw)
    if (!hit || !ASSIGNABLE_MODES.includes(hit.mode) || !isAllowedQuestion(hit.q, allow30)) return
    seen.add(raw)
    ok.push(hit.q)
  })
  const order: string[] = []
  const groups = new Map<string, Question[]>()
  ok.slice(0, max).forEach((q) => {
    const key = q.passage ? `p:${q.passage}` : `q:${q.id}`
    if (!groups.has(key)) {
      groups.set(key, [])
      order.push(key)
    }
    groups.get(key)!.push(q)
  })
  return order.flatMap((k) => groups.get(k)!.map((q) => q.id))
}

/** 고른 ID 들의 유형 목록 */
export function modesOf(bank: QuestionBank, ids: string[]): QuizMode[] {
  const idx = indexBank(bank)
  return [...new Set(ids.map((id) => idx.get(id)?.mode).filter((m): m is QuizMode => !!m))]
}

/** 저장된 ID 로 화면에 쓸 문항을 다시 만든다(보기 순서 고정) */
export function resolveItems(bank: QuestionBank, ids: string[]): QuizItem[] {
  const idx = indexBank(bank)
  return ids.flatMap((id) => {
    const hit = idx.get(id)
    if (!hit) return []
    const { q, mode } = hit
    return [{ id: q.id, mode, q: q.q, o: q.o, a: q.a, e: q.e, lv: q.lv, src: q.src, orig: q.orig, passage: q.passage, sub: q.sub, ui: q.ui, tk: q.tk, acc: q.acc }]
  })
}

export interface GradedAnswer {
  id: string
  chosen: string | null
  correct: boolean
}

/** 채점 — 답은 보기 텍스트로 받아 비교한다 */
export function gradeAnswers(bank: QuestionBank, ids: string[], answers: Record<string, unknown>) {
  const idx = indexBank(bank)
  const graded: GradedAnswer[] = ids.map((id) => {
    const hit = idx.get(id)
    const raw = answers[id]
    const chosen = typeof raw === 'string' ? raw.slice(0, 500) : null
    return { id, chosen, correct: !!hit && isRight(hit.q, chosen) }
  })
  return { graded, score: graded.filter((g) => g.correct).length, total: ids.length }
}
