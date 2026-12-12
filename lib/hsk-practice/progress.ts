// 진도 상태 계산 — 원본 HSK 사이트의 normState / SRS(grade) / 오늘 계획 / 연속일 로직을 그대로 옮김.
// 순수 함수만 둔다(저장은 useHskProgress 훅이 담당).
import { NPD_OPTS } from './constants'
import type { DayRecord, HskProgress, SrsCard, VocabItem } from './types'

export const DAY = 86_400_000

export function todayStr(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function normProgress(raw: unknown): HskProgress {
  const s = (raw && typeof raw === 'object' ? raw : {}) as Partial<HskProgress>
  const obj = <T,>(v: unknown, d: T): T => (v && typeof v === 'object' ? (v as T) : d)
  const quiz = obj<Partial<HskProgress['quiz']>>(s.quiz, {})
  const settings = Object.assign({ newPerDay: 15 }, obj<Partial<HskProgress['settings']>>(s.settings, {}))
  if (!(NPD_OPTS as readonly number[]).includes(settings.newPerDay)) {
    settings.newPerDay = NPD_OPTS.reduce((a, b) =>
      Math.abs(b - settings.newPerDay) < Math.abs(a - settings.newPerDay) ? b : a,
    )
  }
  return {
    cards: obj(s.cards, {}),
    daily: obj(s.daily, {}),
    trendSeen: obj(s.trendSeen, {}),
    quiz: {
      stats: obj(quiz.stats, {}),
      wrong: obj(quiz.wrong, {}),
      done: obj(quiz.done, {}),
    },
    review: obj(s.review, {}),
    cards30: obj(s.cards30, {}),
    focus30: obj(s.focus30, {}),
    settings,
  }
}

/** 오늘(또는 지정일) 기록 — 없으면 만들어 넣는다(호출 측 상태를 바꾼다). */
export function dayRec(p: HskProgress, k: string = todayStr()): DayRecord {
  return p.daily[k] || (p.daily[k] = { n: 0, r: 0 })
}

/* ── SRS (SM-2 변형) ── */

/** g: 0 모름 · 1 헷갈림(짧게) · 2 알긴 함 · 3 잘 앎 */
export function grade(c: SrsCard, g: 0 | 1 | 2 | 3, now = Date.now()) {
  c.reps = c.reps || 0
  c.ease = c.ease || 2.5
  const wasReview = c.state === 'review'
  if (g === 0) {
    c.ease = Math.max(1.3, c.ease - 0.2)
    c.interval = 0
    c.due = now + 5 * 60_000
    c.state = 'learning'
    if (wasReview) c.lapses = (c.lapses || 0) + 1
  } else if (g === 1) {
    if (wasReview) {
      c.ease = Math.max(1.3, c.ease - 0.15)
      c.interval = Math.max(1, +(c.interval * 1.2).toFixed(2))
      c.due = now + c.interval * DAY
    } else {
      c.due = now + 10 * 60_000
      c.state = 'learning'
    }
  } else if (g === 2) {
    if (wasReview) {
      c.interval = Math.round(c.interval * c.ease)
      c.reps++
      c.due = now + c.interval * DAY
    } else {
      c.interval = 1
      c.state = 'review'
      c.reps++
      c.due = now + DAY
    }
  } else {
    c.ease = Math.min(3.2, c.ease + 0.15)
    if (wasReview) {
      c.interval = Math.round(c.interval * c.ease * 1.35)
      c.reps++
      c.due = now + c.interval * DAY
    } else {
      c.interval = 3
      c.state = 'review'
      c.reps++
      c.due = now + 3 * DAY
    }
  }
  c.last = now
}

export function gradePreview(c: SrsCard | undefined, g: 2 | 3, isNew: boolean): string {
  if (isNew || !c) return g === 2 ? '1일' : '3일'
  const e = c.ease || 2.5
  const iv = c.interval || 1
  const n = g === 2 ? Math.round(iv * e) : Math.round(iv * e * 1.35)
  return n >= 30 ? `${Math.round(n / 30)}개월` : `${n}일`
}

function todayStartMs() {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

export function studiedToday(c: SrsCard | undefined): boolean {
  return !!c && (c.last || 0) >= todayStartMs()
}

export function uniqueTodayCount(p: HskProgress): number {
  let n = 0
  for (const k in p.cards) if (studiedToday(p.cards[k])) n++
  return n
}

export function dueList(p: HskProgress, vocab: VocabItem[], horizon = 0): string[] {
  const now = Date.now() + horizon
  return vocab
    .filter((v) => {
      const c = p.cards[v.h]
      return c && !c.suspended && (c.state === 'learning' || c.state === 'review') && (c.due ?? 0) <= now
    })
    .sort((a, b) => (p.cards[a.h].due ?? 0) - (p.cards[b.h].due ?? 0))
    .map((v) => v.h)
}

export function newList(p: HskProgress, vocab: VocabItem[]): string[] {
  return vocab
    .filter((v) => {
      const c = p.cards[v.h]
      return (!c || c.state === 'new') && !(c && c.suspended)
    })
    .map((v) => v.h)
}

/** 하루 목표(newPerDay)는 '새 단어 + 복습' 카드 수. 오늘 틀려서 다시 나오는 반복은 목표에 넣지 않는다. */
export function planToday(p: HskProgress, vocab: VocabItem[], ahead: boolean) {
  const budget = p.settings.newPerDay
  const remaining = ahead ? budget : Math.max(0, budget - uniqueTodayCount(p))
  const due = dueList(p, vocab, ahead ? 3 * DAY : 0)
  const repeat = due.filter((h) => studiedToday(p.cards[h]))
  const rev = due.filter((h) => !studiedToday(p.cards[h]))
  const news = newList(p, vocab)
  let nNew = Math.min(news.length, Math.round(remaining / 3))
  let nRev = Math.min(rev.length, remaining - nNew)
  nNew = Math.min(news.length, remaining - nRev)
  nRev = Math.min(rev.length, remaining - nNew)
  return { budget, remaining, repeat, rev: rev.slice(0, nRev), news: news.slice(0, nNew), backlog: rev.length }
}

/** 세션 카드 순서: 오늘 반복 → (복습 2 : 새 단어 1) 교차 */
export function buildQueue(p: HskProgress, vocab: VocabItem[], ahead: boolean): string[] {
  const plan = planToday(p, vocab, ahead)
  const q = plan.repeat.slice()
  const due = plan.rev
  const news = plan.news
  let i = 0
  let j = 0
  let k = 0
  while (i < due.length || j < news.length) {
    if (i < due.length && (k % 3 !== 0 || j >= news.length)) q.push(due[i++])
    else if (j < news.length) q.push(news[j++])
    else q.push(due[i++])
    k++
  }
  return q
}

/* ── 통계 ── */

function hasActivity(p: HskProgress, k: string) {
  const r = p.daily[k]
  return !!r && r.n + r.r > 0
}

/** HSK 단어 학습 기준 연속일(친구 비교용). 앱 전체 연속일은 errornote gamification_stats 를 쓴다. */
export function streakCount(p: HskProgress): number {
  let s = 0
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  if (!hasActivity(p, todayStr(d))) d.setTime(d.getTime() - DAY)
  while (hasActivity(p, todayStr(d))) {
    s++
    d.setTime(d.getTime() - DAY)
  }
  return s
}

export function isLearned(c: SrsCard | undefined): boolean {
  return !!c && (!!c.introduced || c.state === 'review' || c.state === 'learning')
}

export function learnedCount(p: HskProgress): number {
  let n = 0
  for (const k in p.cards) if (isLearned(p.cards[k])) n++
  return n
}

export function matureCount(p: HskProgress): number {
  let n = 0
  for (const k in p.cards) if ((p.cards[k].interval || 0) >= 21) n++
  return n
}

/** 관리자 시트·친구 비교용 요약 */
export function statsOf(p: HskProgress) {
  let reps = 0
  for (const k in p.cards) reps += p.cards[k].reps || 0
  const days = Object.keys(p.daily).filter((k) => hasActivity(p, k)).sort()
  const t = p.daily[todayStr()] || { n: 0, r: 0 }
  return {
    introduced: learnedCount(p),
    mature: matureCount(p),
    reps,
    activeDays: days.length,
    streak: streakCount(p),
    today: t.n + t.r,
    last: days[days.length - 1] || '-',
  }
}

/** 친구 비교에 공개하는 최소 통계(friend_stats 행) */
export function friendStatsOf(p: HskProgress) {
  const today = todayStr()
  const t = p.daily[today] || { n: 0, r: 0 }
  let wl = 0
  let wq = 0
  let wc = 0
  const base = new Date()
  base.setHours(0, 0, 0, 0)
  for (let i = 0; i < 7; i++) {
    const r = p.daily[todayStr(new Date(base.getTime() - i * DAY))]
    if (r) {
      wl += (r.n || 0) + (r.r || 0)
      wq += r.q || 0
      wc += r.qc || 0
    }
  }
  return {
    stat_date: today,
    streak: streakCount(p),
    today_learn: (t.n || 0) + (t.r || 0),
    today_quiz: t.q || 0,
    week_learn: wl,
    week_quiz: wq,
    week_correct: wc,
    learned: learnedCount(p),
  }
}
