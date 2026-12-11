// HSK 3.0 단어 카드 — 스스로 평가하지 않고 '문제로' 확인하는 카드.
// 카드를 맞힌 횟수에 따라 문제 모양이 바뀐다: 한자→뜻 · 예문 빈칸 · 발음 듣고 한자 · 뜻→한자.
// 맞고 틀린 결과와 걸린 시간으로 간격 반복 등급(0·2·3)을 자동으로 정한다.
import type { SrsCard } from './types'

export type CardTask = 'meaning' | 'cloze' | 'listen' | 'reverse'

/** 문제 모양 이름(화면 표시용) */
export const TASK_KO: Record<CardTask, string> = {
  meaning: '한자 보고 뜻 고르기',
  cloze: '예문 빈칸에 알맞은 단어',
  listen: '발음 듣고 한자 고르기',
  reverse: '뜻 보고 한자 고르기',
}

const ORDER: CardTask[] = ['meaning', 'cloze', 'listen', 'reverse']

/** 이 카드에 낼 문제 모양 — 처음 보는 카드는 늘 '한자→뜻', 예문이 없으면 빈칸 대신 '뜻→한자' */
export function pickTask(c: SrsCard | undefined, hasCloze: boolean): CardTask {
  if (!c || c.state === 'new' || !c.reps) return 'meaning'
  const t = ORDER[(c.reps + (c.lapses ?? 0)) % ORDER.length]
  return t === 'cloze' && !hasCloze ? 'reverse' : t
}

/** 예문에서 그 단어를 빈칸으로 — 한 줄짜리, 너무 길지 않은 문장만 */
export function clozeOf(sentence: string, word: string): string | null {
  const z = sentence.trim()
  if (!z || z.includes('\n') || !z.includes(word)) return null
  const han = (z.match(/[㐀-鿿]/g) ?? []).length
  if (han < word.length + 4 || han > 45) return null
  return z.replace(word, '＿＿')
}

export interface Choice {
  key: string
  text: string
}

function shuffle<T>(a: T[], rnd = Math.random): T[] {
  const r = [...a]
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[r[i], r[j]] = [r[j], r[i]]
  }
  return r
}

/**
 * 보기 3개(정답 + 오답 2) — 'meaning' 은 뜻 보기, 나머지는 한자 보기.
 * 한자 보기는 글자 수가 같은 단어를 먼저 골라 글자 수로 정답을 짐작하지 못하게 한다.
 * pool: [단어, 뜻] 목록
 */
export function choicesFor(task: CardTask, word: string, meaning: string, pool: [string, string][], rnd = Math.random): Choice[] {
  const others = pool.filter(([w, k]) => w !== word && k && k !== meaning)
  let picks: [string, string][]
  if (task === 'meaning') {
    picks = shuffle(others, rnd).slice(0, 2)
  } else {
    const same = shuffle(others.filter(([w]) => w.length === word.length), rnd)
    picks = (same.length >= 2 ? same : shuffle(others, rnd)).slice(0, 2)
  }
  const all: [string, string][] = [[word, meaning], ...picks]
  return shuffle(all, rnd).map(([w, k]) => ({ key: w, text: task === 'meaning' ? k : w }))
}

/**
 * 결과 → 간격 반복 등급. 틀리면 0(곧 다시).
 * 처음 보는·익히는 중인 카드는 맞혀도 2(내일) — 보기 3개라 찍어서 맞을 수 있으니 바로 며칠 뒤로 보내지 않는다.
 * 복습 카드는 빨리(6초 안) 맞히면 3(간격을 더 늘림), 망설이면 2.
 */
export function autoGrade(correct: boolean, ms: number, c: SrsCard | undefined): 0 | 2 | 3 {
  if (!correct) return 0
  if (!c || c.state !== 'review') return 2
  return ms < 6000 ? 3 : 2
}

/** 서로 다른 날 세 번 이상 맞혀 복습 간격이 생긴 카드 = '익힘' */
export function isMastered(c: SrsCard | undefined): boolean {
  return !!c && c.state === 'review' && (c.reps ?? 0) >= 3
}
