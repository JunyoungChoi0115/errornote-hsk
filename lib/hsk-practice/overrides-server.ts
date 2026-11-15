// 서버 전용: 교수자가 인정한 답(hsk_answer_overrides)을 문항 은행의 허용 답(acc)에 합친다.
import { createAdminClient } from '@/lib/supabase'
import { SERVER_BANK } from './bank-server'
import type { QuestionBank, QuizMode } from './types'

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

/** 채점용 은행 — 인정한 답까지 포함 */
export async function gradingBank(): Promise<QuestionBank> {
  try {
    return mergeOverrides(SERVER_BANK, await loadOverrides())
  } catch {
    return SERVER_BANK
  }
}
