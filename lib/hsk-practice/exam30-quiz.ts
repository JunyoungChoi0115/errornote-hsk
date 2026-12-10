// HSK 3.0 파트별 문항 뽑기 — 문제 탭의 '3.0 시험지 구성'에서 쓴다.
// 같은 녹음·같은 지문에 딸린 문항은 흩어지지 않게 묶고, 묶음 안은 시험지 번호 순서대로 둔다.
import { classify30, EXAM_MODES, PART30, PARTS30, type PartKey } from './exam30'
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

/** 녹음·지문 묶음 단위로 섞어서 count 문항 안팎을 뽑는다(묶음은 자르지 않음, 최소 한 묶음) */
export function drawGrouped(items: QuizItem[], count: number): QuizItem[] {
  const groups = new Map<string, QuizItem[]>()
  for (const it of items) {
    const key = it.audio ? `a:${it.audio}` : it.passage ? `p:${it.passage}` : `i:${it.id}`
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key)!.push(it)
  }
  const ordered = (g: QuizItem[]) => [...g].sort((a, b) => qNo(a) - qNo(b) || a.id.localeCompare(b.id))
  const out: QuizItem[] = []
  const rest: QuizItem[][] = []
  for (const g of shuffle([...groups.values()])) {
    if (out.length >= count) break
    if (out.length && out.length + g.length > count) rest.push(g)
    else out.push(...ordered(g))
  }
  // 아직 모자라면 남은 묶음 중 가장 작은 것으로 채운다(조금 넘칠 수 있음)
  while (out.length < count && rest.length) {
    rest.sort((x, y) => x.length - y.length)
    out.push(...ordered(rest.shift()!))
  }
  return out
}

/** 파트 연습 문항 — near 를 켜면 옛 형식 연습 문항도 섞는다 */
export function startPartQuiz(bank: QuestionBank, part: PartKey, count: number, withNear = false): QuizItem[] {
  const p = partPool(bank, part)
  return drawGrouped(withNear ? [...p.fit, ...p.near] : p.fit, count)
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

/** 3.0 모의고사 문항 — 파트 순서(듣기 1·2·3 → 독해 1·2·3)대로, 파트 안은 녹음·지문 묶음 단위 */
export function startMock30(bank: QuestionBank, lv: 5 | 6, n?: number): QuizItem[] {
  return mock30Plan(lv, n).flatMap(({ part, qs }) => {
    const k = itemsFor(part, qs)
    const items = drawGrouped(partPool(bank, part).fit, k)
    // 미니는 마지막 묶음의 뒷문항을 잘라 문항 수를 맞춘다(같은 녹음·지문의 앞 번호부터)
    return n ? items.slice(0, k) : items
  })
}
