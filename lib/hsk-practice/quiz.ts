// 문제 풀이 — 원본 HSK 사이트의 buildModeItems / prioritizeReview / 모의고사 / 단어장 퀴즈 로직.
import { v30Allowed } from './v30'
import { INCLUDE_EXAM_ITEMS, MOCK_MODES } from './constants'
import { wordInfo, type WordSources } from './word-info'
import type {
  HskProgress,
  Question,
  QuestionBank,
  QuizItem,
  QuizMode,
  WordbookEntry,
} from './types'

export type LevelFilter = 'all' | '4' | '5' | '6'

export function shuffle<T>(a: T[]): T[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** 약 1주 주기로만 바뀌는 시드 — 문제 순서가 매번 뒤섞이지 않게 한다. */
export function weekSeed(salt: string): number {
  const week = Math.floor(Date.now() / 6048e5)
  let h = (week * 2654435761) >>> 0
  for (let i = 0; i < salt.length; i++) h = Math.imul(h ^ salt.charCodeAt(i), 16777619) >>> 0
  return h || 1
}

export function seededShuffle<T>(arr: T[], seed: number): T[] {
  let s = seed || 1
  const rnd = () => {
    s ^= s << 13
    s ^= s >>> 17
    s ^= s << 5
    s |= 0
    return (s >>> 0) / 4294967296
  }
  const a = arr.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function allowed(q: Question): boolean {
  return (INCLUDE_EXAM_ITEMS || (q.kind !== 'exam' && q.kind !== 'unmarked')) && v30Allowed(q)
}

function lvOK(lv: number, f: LevelFilter) {
  return f === 'all' || lv === Number(f)
}

/** 보기 순서 섞기(정답 위치 쏠림 방지) */
function shuffleOptions(item: QuizItem): QuizItem {
  const correct = item.o[item.a]
  const o = shuffle(item.o.slice())
  return { ...item, o, a: o.indexOf(correct) }
}

function toItem(q: Question, mode: QuizMode): QuizItem {
  const item: QuizItem = {
    id: q.id,
    mode,
    q: q.q,
    o: q.o,
    a: q.a,
    e: q.e,
    lv: q.lv,
    src: q.src,
    kind: q.kind,
    orig: q.orig,
    passage: q.passage,
    audio: q.audio,
    sub: q.sub,
    ui: q.ui,
    tk: q.tk,
    acc: q.acc,
  }
  return q.shuffle && !q.ui ? shuffleOptions(item) : item
}

export function modeItems(bank: QuestionBank, mode: QuizMode, level: LevelFilter): QuizItem[] {
  return (bank[mode] || []).filter((q) => allowed(q) && lvOK(q.lv, level)).map((q) => toItem(q, mode))
}

export function modeCount(bank: QuestionBank, mode: QuizMode, level: LevelFilter): number {
  return (bank[mode] || []).filter((q) => allowed(q) && lvOK(q.lv, level)).length
}

export function reviewIds(p: HskProgress, mode?: QuizMode): string[] {
  return Object.keys(p.quiz.wrong).filter((id) => !mode || p.quiz.wrong[id].mode === mode)
}

/** 같은 유형에서 자주 틀린 문제 2개를 맨 앞으로 */
function prioritizeReview(p: HskProgress, mode: QuizMode, items: QuizItem[]): QuizItem[] {
  const ids = reviewIds(p, mode)
  if (!ids.length) return items
  const picks = ids.sort((a, b) => (p.quiz.wrong[b].n || 0) - (p.quiz.wrong[a].n || 0)).slice(0, 2)
  const front: QuizItem[] = []
  const rest: QuizItem[] = []
  items.forEach((it) => (picks.includes(it.id) ? front.push({ ...it, review: true }) : rest.push(it)))
  front.sort((a, b) => picks.indexOf(a.id) - picks.indexOf(b.id))
  return front.concat(rest)
}

/** n문항만 뽑을 때 푸는 방식(보기 고르기·OX·쓰기·배열)이 고루 섞이게 돌아가며 뽑는다 */
export function pickVaried(items: QuizItem[], n: number): QuizItem[] {
  const groups = new Map<string, QuizItem[]>()
  shuffle(items).forEach((it) => {
    const k = it.ui ?? 'mc'
    if (!groups.has(k)) groups.set(k, [])
    groups.get(k)!.push(it)
  })
  const lists = shuffle([...groups.values()])
  const out: QuizItem[] = []
  while (out.length < n && lists.some((l) => l.length)) lists.forEach((l) => l.length && out.length < n && out.push(l.shift()!))
  return shuffle(out)
}

export function startModeQuiz(bank: QuestionBank, p: HskProgress, mode: QuizMode, level: LevelFilter, n?: number): QuizItem[] {
  if (n) {
    // 정해진 수만 풀 때: 복습할 문항(최대 2개)을 먼저 넣고 나머지는 매번 새로 고루 뽑는다
    const all = prioritizeReview(p, mode, modeItems(bank, mode, level))
    const front = all.filter((it) => it.review)
    const rest = all.filter((it) => !it.review)
    return [...front, ...pickVaried(rest, Math.max(0, n - front.length))]
  }
  return prioritizeReview(p, mode, seededShuffle(modeItems(bank, mode, level), weekSeed(mode + level)))
}

export function startMixedQuiz(bank: QuestionBank, modes: QuizMode[], level: LevelFilter, count: number): QuizItem[] {
  const pool = modes.flatMap((m) => modeItems(bank, m, level))
  return shuffle(pool).slice(0, count)
}

export function startMockQuiz(bank: QuestionBank, level: LevelFilter, count: number): QuizItem[] {
  return startMixedQuiz(bank, MOCK_MODES, level, count)
}

export function startReviewQuiz(p: HskProgress): QuizItem[] {
  return shuffle(
    Object.keys(p.quiz.wrong).map((id) => {
      const w = p.quiz.wrong[id]
      return {
        id,
        mode: w.mode,
        q: w.q,
        o: w.o,
        a: w.a,
        e: w.e,
        src: w.src,
        passage: w.passage,
        audio: w.audio,
        orig: !!w.orig,
        ui: w.ui,
        tk: w.tk,
        acc: w.acc,
        review: true,
      }
    }),
  )
}

/** 문제 영역에 보여줄 HTML(데이터의 정적 마크업 포함) */
export function qhtmlFor(item: QuizItem, esc: (s: string) => string): string {
  if (item.qhtml) return item.qhtml
  const m = item.mode
  if (m === 'fill') return item.q.replace('____', '<span class="blank">____</span>')
  if (m === 'cloze') return esc(item.q).replace(/ ____ /g, ' <span class="blank">____</span> ')
  if (m === 'bing') return '다음 중 <b>어법상 틀린</b> 문장을 고르세요.'
  if (m === 'listen') return esc(item.q)
  return item.q
}

export const SENTENCE_MODES = new Set(['bing', 'cloze', 'build', 'buyu', 'qtrans'])

export function escapeHtml(s: string): string {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string)
}

export function highlightTerm(sentence: string, term: string): string {
  const e = escapeHtml(sentence)
  const t = escapeHtml(term)
  return e.split(t).join(`<b class="hsk-tw">${t}</b>`)
}

/* ── 단어장 퀴즈 (errornote 단어장 = vocabulary 테이블) ── */

export interface SentenceSources extends WordSources {
  questions?: QuestionBank
}

const sentCacheMap = new WeakMap<object, { z: string; k: string }[]>()

function sentCache(src: SentenceSources) {
  const hit = sentCacheMap.get(src.vocab)
  if (hit) return hit
  const out: { z: string; k: string }[] = []
  const seen = new Set<string>()
  const add = (z0: string | undefined, k?: string) => {
    const z = String(z0 || '').replace(/<[^>]+>/g, '').trim()
    if (z.length < 6 || z.length > 80 || seen.has(z)) return
    seen.add(z)
    out.push({ z, k: k || '' })
  }
  const split = (t?: string) => String(t || '').replace(/<[^>]+>/g, ' ').match(/[^。！？\n]+[。！？]?/g) || []
  src.vocab.forEach((v) => add(v.ex, v.ek))
  src.trend?.forEach((t) => {
    if (t.ex) add(t.ex.z, t.ex.k)
    ;(t.d || []).forEach((l) => add(l.z, l.k))
  })
  src.idiom?.forEach((t) => (t.ex || []).forEach((x) => add(x.z, x.k)))
  const qb = src.questions
  if (qb) {
    const passages = new Set<string>()
    qb.read.forEach((r) => r.passage && passages.add(r.passage))
    passages.forEach((p) => split(p).forEach((s) => add(s)))
    qb.listen.forEach((x) => split(x.audio).forEach((s) => add(s)))
    qb.fill.forEach((x) => split(x.q).forEach((s) => add(s.replace(/\s*____\s*/g, '……'))))
    qb.cloze.forEach((x) => split(x.q).forEach((s) => add(s.replace(/\s*____\s*/g, '……'))))
  }
  sentCacheMap.set(src.vocab, out)
  return out
}

export function wordExamples(src: SentenceSources, h: string): { z: string; k: string }[] {
  const out: { z: string; k: string }[] = []
  const t = src.trend?.find((x) => x.h === h)
  if (t?.d && t.d.some((l) => l.z.includes(h))) {
    out.push({ z: t.d.map((l) => `${l.a}：${l.z}`).join('\n'), k: t.d.map((l) => l.k).join(' / ') })
  }
  const direct: { z: string; k: string }[] = []
  const v = src.vocab.find((x) => x.h === h)
  if (v?.ex) direct.push({ z: v.ex, k: v.ek || '' })
  if (t?.ex) direct.push({ z: t.ex.z, k: t.ex.k })
  src.idiom?.find((x) => x.h === h)?.ex?.forEach((x) => direct.push({ z: x.z, k: x.k }))
  direct.forEach((x) => {
    if (x.z && x.z.includes(h)) out.push(x)
  })
  if (!out.length) {
    sentCache(src)
      .filter((x) => x.z.includes(h))
      .sort((a, b) => (b.k ? 1 : 0) - (a.k ? 1 : 0) || a.z.length - b.z.length)
      .slice(0, 3)
      .forEach((x) => out.push(x))
  }
  return out
}

export function buildWordbookQuiz(src: SentenceSources, entries: WordbookEntry[], max = 10): QuizItem[] {
  const clean = (k?: string | null) => (k && !String(k).startsWith('구성:') ? k : '')
  const words = entries.map((e) => {
    const w = wordInfo(src, e.chinese)
    return { h: e.chinese, p: w.p || e.pinyin || '', k: clean(e.korean) || clean(w.k) }
  })
  const pool = words.filter((w) => w.k).concat(src.vocab.map((v) => ({ h: v.h, p: v.p, k: v.k })))
  const distract = (w: { h: string; k: string }, key: 'h' | 'k') => {
    const seen = new Set([w[key]])
    const res: string[] = []
    let cand = shuffle(pool.slice())
    if (key === 'h') cand = cand.sort((a, b) => Math.abs(a.h.length - w.h.length) - Math.abs(b.h.length - w.h.length))
    for (const x of cand) {
      if (x.h === w.h || !x[key] || seen.has(x[key])) continue
      seen.add(x[key])
      res.push(x[key])
      if (res.length === 3) break
    }
    return res
  }
  const tip = (s: string) => `<div class="hsk-tip">${s}</div>`
  const mk = (w: { h: string; p: string; k: string }, type: string): QuizItem | null => {
    const info = `${w.h}${w.p ? ` (${w.p})` : ''}${w.k ? ` = ${w.k}` : ''}`
    if (type === 'mean') {
      const d = distract(w, 'k')
      if (d.length < 3) return null
      const o = shuffle([w.k, ...d])
      const head =
        `<span class="font-cn-sans" style="font-size:26px;font-weight:700">${escapeHtml(w.h)}</span>` +
        (w.p ? ` <span class="hsk-pinyin">${escapeHtml(w.p)}</span>` : '')
      return { id: `wbmean:${w.h}`, mode: 'wbmean', wordbookWord: w.h, q: `${w.h} — 뜻 고르기`, qhtml: tip('이 단어의 뜻으로 알맞은 것을 고르세요') + head, o, a: o.indexOf(w.k), e: info }
    }
    if (type === 'word') {
      const d = distract(w, 'h')
      if (d.length < 3) return null
      const o = shuffle([w.h, ...d])
      return { id: `wbword:${w.h}`, mode: 'wbword', wordbookWord: w.h, q: `${w.k} — 단어 고르기`, qhtml: tip('다음 뜻에 해당하는 단어를 고르세요') + `<span style="font-size:20px;font-weight:700">${escapeHtml(w.k)}</span>`, o, a: o.indexOf(w.h), e: info }
    }
    const exs = wordExamples(src, w.h)
    if (!exs.length) return null
    const ex = exs[Math.floor(Math.random() * exs.length)]
    const d = distract(w, 'h')
    if (d.length < 3) return null
    const o = shuffle([w.h, ...d])
    const blank = ex.z.split(w.h).join('____')
    return {
      id: `wbfill:${w.h}`,
      mode: 'wbfill',
      wordbookWord: w.h,
      q: blank.replace(/\n/g, ' / '),
      qhtml:
        tip(ex.z.includes('\n') ? '회화문의 빈칸에 알맞은 단어를 고르세요' : '빈칸에 알맞은 단어를 고르세요') +
        escapeHtml(blank).replace(/\n/g, '<br>').replace(/____/g, '<span class="blank">____</span>'),
      o,
      a: o.indexOf(w.h),
      e: `${info} · ${ex.z.replace(/\n/g, ' ')}${ex.k ? ` → ${ex.k}` : ''}`,
    }
  }
  const order = shuffle(words.slice()).map((w) => ({ ...w, types: shuffle([...(w.k ? ['mean', 'word'] : []), 'fill']) }))
  const items: QuizItem[] = []
  let progress = true
  while (items.length < max && progress) {
    progress = false
    for (const w of order) {
      if (items.length >= max) break
      const t = w.types.shift()
      if (!t) continue
      progress = true
      const it = mk(w, t)
      if (it) items.push(it)
    }
  }
  return shuffle(items)
}
