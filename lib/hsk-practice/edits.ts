// 운영자가 고친 문항(정답·허용 답·해설)을 문항 은행 위에 덧씌우는 순수 함수 — 서버·브라우저 공용.
import type { Question, QuestionBank, QuizMode } from './types'

export interface QuestionEdit {
  /** 직접 쓰기·배열 문항의 대표 정답 */
  answer?: string | null
  /** 보기 고르기·O/X 문항의 정답 번호 */
  a?: number | null
  e?: string | null
  /** 허용 답 전체(배열이면 원본 acc 를 통째로 교체) */
  acc?: string[] | null
}

const isOpen = (q: Question) => q.ui === 'type' || q.ui === 'arrange'

/** 한 문항에 고침을 적용한 복사본 */
export function applyEdit(q: Question, ed: QuestionEdit): Question {
  const out: Question = { ...q }
  if (isOpen(q)) {
    if (typeof ed.answer === 'string' && ed.answer.trim()) {
      out.o = [ed.answer.trim()]
      out.a = 0
    }
  } else if (typeof ed.a === 'number' && Number.isInteger(ed.a) && ed.a >= 0 && ed.a < q.o.length) {
    out.a = ed.a
  }
  if (typeof ed.e === 'string') out.e = ed.e
  if (Array.isArray(ed.acc)) out.acc = ed.acc.filter((s) => typeof s === 'string' && s.trim())
  return out
}

/** 고친 문항만 복사해 바꾼 은행(원본은 그대로) — 서버 채점용 */
export function mergeEdits(bank: QuestionBank, edits: Record<string, QuestionEdit>): QuestionBank {
  if (!Object.keys(edits).length) return bank
  const out = { ...bank } as QuestionBank
  ;(Object.keys(bank) as QuizMode[]).forEach((m) => {
    if (!bank[m].some((q) => edits[q.id])) return
    out[m] = bank[m].map((q) => (edits[q.id] ? applyEdit(q, edits[q.id]) : q)) as QuestionBank[QuizMode]
  })
  return out
}

/** 불러온 은행을 그대로 고친다 — 브라우저 쪽(은행 객체를 공유하므로) */
export function mergeEditsInPlace(bank: QuestionBank, edits: Record<string, QuestionEdit>) {
  Object.values(bank).forEach((qs) =>
    qs.forEach((q, i) => {
      const ed = edits[q.id]
      if (ed) qs[i] = applyEdit(q, ed)
    }),
  )
}
