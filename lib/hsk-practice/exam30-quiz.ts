// HSK 3.0 파트별 문항 뽑기 — 문제 탭의 '3.0 시험지 구성'에서 쓴다.
// 같은 녹음·같은 지문에 딸린 문항은 흩어지지 않게 묶고, 묶음 안은 시험지 번호 순서대로 둔다.
import { classify30, EXAM_MODES, PART30, type PartKey } from './exam30'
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
  const out: QuizItem[] = []
  for (const g of shuffle([...groups.values()])) {
    if (out.length && out.length + g.length > count) continue
    out.push(...[...g].sort((a, b) => qNo(a) - qNo(b) || a.id.localeCompare(b.id)))
    if (out.length >= count) break
  }
  return out
}

/** 파트 연습 문항 — near 를 켜면 옛 형식 연습 문항도 섞는다 */
export function startPartQuiz(bank: QuestionBank, part: PartKey, count: number, withNear = false): QuizItem[] {
  const p = partPool(bank, part)
  return drawGrouped(withNear ? [...p.fit, ...p.near] : p.fit, count)
}
