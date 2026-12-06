// 서버 전용: 교수자가 인정한 답(hsk_answer_overrides)을 문항 은행의 허용 답(acc)에 합친다.
import { createAdminClient } from '@/lib/supabase'
import { SERVER_BANK } from './bank-server'
import { mergeEdits, type QuestionEdit } from './edits'
import { indexBank } from './assignment'
import { isRight } from './answer'
import type { Json } from '@/types/database'
import type { QuestionBank, QuizMode } from './types'

/** 운영자가 고친 문항 { 문항ID: 고침 } */
export async function loadEdits(): Promise<Record<string, QuestionEdit>> {
  const { data, error } = await createAdminClient().from('hsk_question_edits').select('qid, answer, a, e, acc')
  if (error) return {}
  const out: Record<string, QuestionEdit> = {}
  ;((data ?? []) as { qid: string; answer: string | null; a: number | null; e: string | null; acc: unknown }[]).forEach((r) => {
    out[r.qid] = { answer: r.answer, a: r.a, e: r.e, acc: Array.isArray(r.acc) ? (r.acc as string[]) : null }
  })
  return out
}

export async function loadOverrides(): Promise<Record<string, string[]>> {
  const { data, error } = await createAdminClient().from('hsk_answer_overrides').select('qid, answer')
  if (error) return {}
  const out: Record<string, string[]> = {}
  ;((data ?? []) as { qid: string; answer: string }[]).forEach((r) => (out[r.qid] ??= []).push(r.answer))
  return out
}

/** 인정한 답이 있는 문항만 복사해 acc 를 늘린 은행(원본은 그대로) */
export function mergeOverrides(bank: QuestionBank, ov: Record<string, string[]>): QuestionBank {
  if (!Object.keys(ov).length) return bank
  const out = { ...bank } as QuestionBank
  ;(Object.keys(bank) as QuizMode[]).forEach((m) => {
    if (!bank[m].some((q) => ov[q.id])) return
    out[m] = bank[m].map((q) => (ov[q.id] ? { ...q, acc: [...(q.acc ?? []), ...ov[q.id]] } : q)) as QuestionBank[QuizMode]
  })
  return out
}

/** 채점용 은행 — 운영자가 고친 정답·허용 답에 교수자가 인정한 답까지 포함 */
export async function gradingBank(): Promise<QuestionBank> {
  try {
    const [ov, ed] = await Promise.all([loadOverrides(), loadEdits()])
    return mergeOverrides(mergeEdits(SERVER_BANK, ed), ov)
  } catch {
    return SERVER_BANK
  }
}

type Graded = { id: string; chosen: string | null; correct: boolean }

/** 정답·허용 답이 바뀌면 그 문항이 들어 있는 풀이·과제 제출을 다시 채점한다(바뀐 건수 반환) */
export async function regrade(qid: string): Promise<number> {
  const admin = createAdminClient()
  const idx = indexBank(await gradingBank())
  let changed = 0
  for (const table of ['hsk_practice_reports', 'hsk_assignment_submissions'] as const) {
    const { data } = await admin.from(table).select('id, answers, score').contains('answers', [{ id: qid }]).limit(1000)
    for (const row of (data ?? []) as { id: string; answers: Json; score: number }[]) {
      const ans = (Array.isArray(row.answers) ? row.answers : []) as unknown as Graded[]
      const next = ans.map((a) => {
        const hit = idx.get(a.id)
        return hit ? { ...a, correct: isRight(hit.q, a.chosen) } : a
      })
      const score = next.filter((a) => a.correct).length
      if (score === row.score && next.every((a, i) => a.correct === ans[i]?.correct)) continue
      await admin.from(table).update({ answers: next as unknown as Json, score }).eq('id', row.id)
      changed++
    }
  }
  return changed
}
