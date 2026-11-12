// 실전 HSK(대시보드 '실전 HSK' → /hsk/session) 문제를 AI 생성 대신 HSK 문제은행에서 뽑는다.
// 급수가 정확히 맞는 문항을 먼저, 모자라면 가까운 급수에서 채운다(3급은 4급부터).

import type { QuizItem as SessionItem } from '@/lib/hsk-quiz'
import type { Question, QuestionBank, QuizMode } from './types'
import { isAllowedQuestion } from './assignment'
import { QLABEL } from './constants'

export type SessionArea = 'listening' | 'reading' | 'writing'

/** 영역별로 쓰는 문제은행 유형 */
export const AREA_MODES: Record<SessionArea, QuizMode[]> = {
  listening: ['listen'],
  reading: ['read', 'qpass', 'fill', 'cloze', 'bing', 'order'],
  writing: ['build', 'ba', 'bei', 'buyu', 'qtrans', 'jieguo', 'quxiang', 'keneng', 'chengdu', 'qingtai'],
}

const stripTags = (h: string) => h.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim()

function shuffle<T>(a: T[]): T[] {
  const r = [...a]
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[r[i], r[j]] = [r[j], r[i]]
  }
  return r
}

function toItem(mode: QuizMode, q: Question): SessionItem {
  const options = q.o.map(stripTags)
  const base = {
    instructions: QLABEL[mode] ?? '',
    question: stripTags(q.q),
    options,
    answer: options[q.a],
    explanation: q.e ?? '',
  }
  if (mode === 'listen') return { kind: 'listening', ...base, audioScript: q.audio ?? '' }
  return { kind: 'reading', ...base, ...(q.passage ? { passage: stripTags(q.passage) } : {}) }
}

/** 급수·영역에 맞는 문항 n개(같은 지문 문항은 하나만). 실제 뽑은 급수 목록도 돌려준다. */
export function pickSessionItems(bank: QuestionBank, area: SessionArea, level: number, n: number) {
  const pool: { mode: QuizMode; q: Question }[] = []
  AREA_MODES[area].forEach((mode) => (bank[mode] || []).forEach((q) => isAllowedQuestion(q) && pool.push({ mode, q })))
  // 급수 차이가 작은 순 → 같은 차이면 무작위
  const ranked = shuffle(pool).sort((x, y) => Math.abs((x.q.lv ?? level) - level) - Math.abs((y.q.lv ?? level) - level))
  const seenPassage = new Set<string>()
  const out: { mode: QuizMode; q: Question }[] = []
  for (const p of ranked) {
    if (out.length >= n) break
    if (p.q.passage) {
      if (seenPassage.has(p.q.passage)) continue
      seenPassage.add(p.q.passage)
    }
    if (!p.q.o?.length) continue
    out.push(p)
  }
  const levels = [...new Set(out.map((p) => p.q.lv).filter(Boolean))].sort()
  return { items: shuffle(out).map((p) => toItem(p.mode, p.q)), levels }
}
