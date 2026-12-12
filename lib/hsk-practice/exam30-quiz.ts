// HSK 3.0 파트별 문항 뽑기 — 문제 탭의 '3.0 시험지 구성'에서 쓴다.
// 같은 녹음·같은 지문에 딸린 문항은 흩어지지 않게 묶고, 묶음 안은 시험지 번호 순서대로 둔다.
import { classify30, EXAM_MODES, PART30, PARTS30, type PartKey, type Section30 } from './exam30'
import { modeItems } from './quiz'
import type { QuestionBank, QuizItem, QuizMode } from './types'

export interface PartPool {
  /** 3.0 형식 그대로 */
  fit: QuizItem[]
  /** 같은 파트 연습용(옛 형식) */
  near: QuizItem[]
}

/** 한 파트에 해당하는 문항(공개 스위치·기출 설정은 modeItems 가 이미 거른다) */
export function partPool(bank: QuestionBank, part: PartKey): PartPool {
  const lv = PART30[part].lv
  const fit: QuizItem[] = []
  const near: QuizItem[] = []
  for (const mode of EXAM_MODES) {
    for (const it of modeItems(bank, mode as QuizMode, 'all')) {
      const t = classify30(mode, it)
      if (t.part !== part) continue
      if (t.fit === 'fit' && it.lv === lv) fit.push(it)
      else if (t.fit === 'near' || t.fit === 'fit') near.push(it)
    }
  }
  return { fit, near }
}

/** 문항 앞 번호("20. …", "第51题") — 묶음 안 순서용 */
function qNo(it: QuizItem): number {
  const m = it.q.match(/^\s*(\d+)\s*[.．、]/) ?? it.q.match(/第\s*（?(\d+)）?\s*[题空]/)
  return m ? Number(m[1]) : Number.MAX_SAFE_INTEGER
}

function shuffle<T>(a: T[]): T[] {
  const r = [...a]
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[r[i], r[j]] = [r[j], r[i]]
  }
  return r
}

/** 한 녹음에 딸린 문항 수가 정해진 파트 — 5급 듣기 2부분은 글마다 2문항 */
export const PER_GROUP: Partial<Record<PartKey, number>> = { 'L5-2': 2 }

/** 녹음·지문 묶음 단위로 섞어서 count 문항 안팎을 뽑는다(묶음은 자르지 않음, 최소 한 묶음).
 *  per 를 주면 묶음마다 그 수만큼만(무작위로 골라 번호 순서대로) 쓴다. */
export function drawGrouped(items: QuizItem[], count: number, per?: number): QuizItem[] {
  const groups = new Map<string, QuizItem[]>()
  for (const it of items) {
    const key = it.audio ? `a:${it.audio}` : it.passage ? `p:${it.passage}` : `i:${it.id}`
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key)!.push(it)
  }
  const ordered = (g: QuizItem[]) =>
    (per && g.length > per ? shuffle(g).slice(0, per) : g).sort((a, b) => qNo(a) - qNo(b) || a.id.localeCompare(b.id))
  if (per) for (const [k, g] of groups) if (g.length < per) groups.delete(k)
  const out: QuizItem[] = []
  const rest: QuizItem[][] = []
  for (const g of shuffle([...groups.values()])) {
    if (out.length >= count) break
    if (out.length && out.length + Math.min(g.length, per ?? g.length) > count) rest.push(g)
    else out.push(...ordered(g))
  }
  // 아직 모자라면 남은 묶음 중 가장 작은 것으로 채운다(조금 넘칠 수 있음)
  while (out.length < count && rest.length) {
    rest.sort((x, y) => x.length - y.length)
    out.push(...ordered(rest.shift()!))
  }
  return out
}

/** 실제로 낼 수 있는 문항 수(글마다 문항 수가 정해진 파트는 그 수만큼만 센다) */
export function usableCount(items: QuizItem[], per?: number): number {
  if (!per) return items.length
  const g = new Map<string, number>()
  for (const it of items) {
    const key = it.audio ? `a:${it.audio}` : it.passage ? `p:${it.passage}` : `i:${it.id}`
    g.set(key, (g.get(key) ?? 0) + 1)
  }
  return [...g.values()].reduce((a, n) => a + (n >= per ? per : 0), 0)
}

/** 파트 연습 문항 — near 를 켜면 옛 형식 연습 문항도 섞는다 */
export function startPartQuiz(bank: QuestionBank, part: PartKey, count: number, withNear = false): QuizItem[] {
  const p = partPool(bank, part)
  return drawGrouped(withNear ? [...p.fit, ...p.near] : p.fit, count, PER_GROUP[part])
}

/** 시험지 문항 수 → 뽑을 항목 수(5문장 배열은 한 항목이 답칸 5개) */
function itemsFor(part: PartKey, examQs: number): number {
  return part === 'R5-2' ? Math.max(1, Math.round(examQs / 5)) : examQs
}

export interface Mock30Plan {
  part: PartKey
  /** 이 모의고사에서 이 파트가 차지하는 시험 문항 수 */
  qs: number
}

/** 3.0 모의고사 구성 — n 이 없으면 정식(듣기+독해 전 문항), 있으면 파트 비율대로 줄인 미니 */
export function mock30Plan(lv: 5 | 6, n?: number): Mock30Plan[] {
  const parts = PARTS30.filter((p) => p.lv === lv && p.sec !== 'write')
  const total = parts.reduce((a, p) => a + p.count, 0)
  if (!n || n >= total) return parts.map((p) => ({ part: p.key, qs: p.count }))
  return parts.map((p) => ({ part: p.key, qs: Math.max(1, Math.round((p.count * n) / total)) }))
}

/** 영역별 시험 시간(분) — 공개된 3.0 시험 구성 기준(5급 듣기 약 25·독해 35·쓰기 40, 6급 약 30·40·45) */
export const EXAM_MIN30: Record<5 | 6, Record<Section30, number>> = {
  5: { listen: 25, read: 35, write: 40 },
  6: { listen: 30, read: 40, write: 45 },
}
/** 쓰기는 최소 글자 수 비율로 나눔(5급 100:200자 → 13·27분, 6급 150:300자 → 15·30분) */
export const WRITE_MIN30: Record<5 | 6, [number, number]> = { 5: [13, 27], 6: [15, 30] }

/** 모의고사에 넣을 쓰기 문항 — 정식은 두 부분 모두, 미니는 실제 비율(72문항 중 2문항)대로 */
export function mock30Writes(n?: number, rnd = Math.random): (0 | 1)[] {
  if (!n) return [0, 1]
  const k = Math.round((2 * n) / 70)
  if (k >= 2) return [0, 1]
  if (k === 1) return [rnd() < 0.5 ? 0 : 1]
  return []
}

/** 모의고사 영역별 제한 시간(분) — 정식은 시험 시간 그대로, 미니는 문항 비율만큼 */
export function mock30Minutes(lv: 5 | 6, n: number | undefined, writes: (0 | 1)[]): Record<Section30, number> {
  const plan = mock30Plan(lv, n)
  const full = PARTS30.filter((p) => p.lv === lv)
  const sum = (sec: Section30, list: { part: PartKey; qs: number }[]) =>
    list.filter((x) => PART30[x.part].sec === sec).reduce((a, x) => a + x.qs, 0)
  const all = full.map((p) => ({ part: p.key, qs: p.count }))
  const t = EXAM_MIN30[lv]
  const scale = (sec: Section30) => {
    const q = sum(sec, plan)
    return q ? Math.max(1, Math.ceil((t[sec] * q) / sum(sec, all))) : 0
  }
  return { listen: scale('listen'), read: scale('read'), write: writes.reduce<number>((a, w) => a + WRITE_MIN30[lv][w], 0) }
}

/** 3.0 모의고사 문항 — 파트 순서(듣기 1·2·3 → 독해 1·2·3)대로, 파트 안은 녹음·지문 묶음 단위 */
export function startMock30(bank: QuestionBank, lv: 5 | 6, n?: number): QuizItem[] {
  return mock30Plan(lv, n).flatMap(({ part, qs }) => {
    const k = itemsFor(part, qs)
    const items = drawGrouped(partPool(bank, part).fit, k, PER_GROUP[part])
    // 미니는 마지막 묶음의 뒷문항을 잘라 문항 수를 맞춘다(같은 녹음·지문의 앞 번호부터).
    // 글마다 문항 수가 정해진 파트는 묶음째로 맞춘다(짝수로 올림)
    const per = PER_GROUP[part]
    return n ? items.slice(0, per ? Math.ceil(k / per) * per : k) : items
  })
}
