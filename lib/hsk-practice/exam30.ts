// HSK 3.0(2025-12 공식 샘플) 5·6급 시험지 구성과, 기존 문항이 그 구성의 어디에 해당하는지 판정.
// 출처: 汉考国际 HSK 5级·6级 考试结构与样题(2025-12). 파트 번호·문항 번호·문항 수는 공식 샘플 그대로.

export type Section30 = 'listen' | 'read' | 'write'
export type PartKey = 'L5-1' | 'L5-2' | 'R5-1' | 'R5-2' | 'R5-3' | 'W5-1' | 'W5-2'
  | 'L6-1' | 'L6-2' | 'L6-3' | 'R6-1' | 'R6-2' | 'R6-3' | 'W6-1' | 'W6-2'

export interface Part30 {
  key: PartKey
  lv: 5 | 6
  sec: Section30
  /** 第几部分 */
  no: number
  /** 시험지 문항 번호 [처음, 끝] */
  nums: [number, number]
  count: number
  /** 짧은 이름 */
  name: string
  /** 무엇을 하는 파트인지 한 줄 */
  desc: string
}

export const PARTS30: Part30[] = [
  { key: 'L5-1', lv: 5, sec: 'listen', no: 1, nums: [1, 19], count: 19, name: '대화 듣기', desc: '짧은 대화(1문항씩)와 긴 대화(2문항씩) 듣고 4지선다' },
  { key: 'L5-2', lv: 5, sec: 'listen', no: 2, nums: [20, 35], count: 16, name: '단문 듣기', desc: '한 사람이 말하는 글을 듣고 글마다 2문항 4지선다' },
  { key: 'R5-1', lv: 5, sec: 'read', no: 1, nums: [36, 45], count: 10, name: '지문 빈칸', desc: '지문의 빈칸에 알맞은 단어·구절 고르기' },
  { key: 'R5-2', lv: 5, sec: 'read', no: 2, nums: [46, 55], count: 10, name: '문장 배열', desc: '문장 A~E를 한 편의 글이 되게 순서대로 배열' },
  { key: 'R5-3', lv: 5, sec: 'read', no: 3, nums: [56, 70], count: 15, name: '지문 독해', desc: '지문을 읽고 여러 문항 4지선다' },
  { key: 'W5-1', lv: 5, sec: 'write', no: 1, nums: [71, 71], count: 1, name: '그림 보고 이야기 쓰기', desc: '그림 4장을 보고 100자 이상 이야기' },
  { key: 'W5-2', lv: 5, sec: 'write', no: 2, nums: [72, 72], count: 1, name: '경험 주제 작문', desc: '주어진 경험 주제로 200자 이상' },
  { key: 'L6-1', lv: 6, sec: 'listen', no: 1, nums: [1, 8], count: 8, name: '단문 내용 일치', desc: '뉴스형 짧은 글을 듣고 내용과 맞는 것 고르기' },
  { key: 'L6-2', lv: 6, sec: 'listen', no: 2, nums: [9, 28], count: 20, name: '설명문 듣기', desc: '설명하는 글을 듣고 글마다 4문항' },
  { key: 'L6-3', lv: 6, sec: 'listen', no: 3, nums: [29, 40], count: 12, name: '대화·인터뷰 듣기', desc: '남녀 대화(인터뷰)를 듣고 대화마다 4문항' },
  { key: 'R6-1', lv: 6, sec: 'read', no: 1, nums: [41, 50], count: 10, name: '지문 빈칸', desc: '지문의 빈칸마다 알맞은 단어 고르기' },
  { key: 'R6-2', lv: 6, sec: 'read', no: 2, nums: [51, 60], count: 10, name: '문장 넣기', desc: '지문 빈칸에 문장 A~F 중 알맞은 것 넣기(하나는 남음)' },
  { key: 'R6-3', lv: 6, sec: 'read', no: 3, nums: [61, 80], count: 20, name: '지문 독해', desc: '설명문을 읽고 글마다 여러 문항 4지선다' },
  { key: 'W6-1', lv: 6, sec: 'write', no: 1, nums: [81, 81], count: 1, name: '실용문', desc: '안내·공지 같은 실용문 150자 이상' },
  { key: 'W6-2', lv: 6, sec: 'write', no: 2, nums: [82, 82], count: 1, name: '논설문', desc: '주제에 대한 논설문 300자 이상' },
]

export const PART30: Record<PartKey, Part30> = Object.fromEntries(PARTS30.map((p) => [p.key, p])) as Record<PartKey, Part30>

export const SEC30_KO: Record<Section30, string> = { listen: '듣기', read: '독해', write: '쓰기' }

/**
 * fit   = 3.0 파트 형식 그대로
 * near  = 그 파트 연습은 되지만 형식이 옛 시험(2.0) 방식(예: 한 문장 빈칸, 조합형 보기, 3문장 배열)
 * old   = 3.0에서 없어진 2.0 형식(병문 판별·어순 배열 문장 완성)
 * class = 수업 문법 연습(시험 파트가 아님)
 */
export type Fit30 = 'fit' | 'near' | 'old' | 'class'

export interface Exam30Tag {
  fit: Fit30
  part?: PartKey
  /** 2.0 기출 문항(옛 시험 원문) */
  past20?: boolean
  /** fit 이 아닐 때 왜 그런지 한 줄 */
  note?: string
}

/** 판정에 필요한 최소 정보 — Question 과 QuizItem 둘 다 이 모양을 가진다 */
export interface Classifiable {
  q: string
  o: string[]
  lv?: number
  src?: string
  audio?: string
  kind?: string
  /** 세부 유형 — read 의 'insert'(문장 넣기) 등 */
  sub?: string
}

/** 3.0 형식 파트가 있는 시험 유형 */
export const EXAM_MODES = ['listen', 'read', 'fill', 'cloze', 'order', 'bing', 'build'] as const

const DIALOGUE = /(^|[\s。！？!?”"])(男|女)[:：]/

/** "A. …<br>B. …" 꼴 문장 수 */
function sentenceCount(q: string): number {
  return (q.match(/(^|<br\s*\/?>)\s*[A-F][.．、]/g) ?? []).length
}

/** 시험지에서 몇 문항으로 세는지 — 5문장 배열 한 세트는 답칸 5개 */
export function examWeight(t: Exam30Tag): number {
  return t.fit === 'fit' && t.part === 'R5-2' ? 5 : 1
}

function isPast(x: Classifiable): boolean {
  return x.kind === 'exam' || /기출/.test(x.src ?? '')
}

/** 한 문항이 HSK 3.0 시험지의 어디에 해당하는지 */
export function classify30(mode: string, x: Classifiable): Exam30Tag {
  const lv = x.lv === 6 ? 6 : 5
  const past20 = isPast(x) || undefined
  switch (mode) {
    case 'listen': {
      const audio = x.audio ?? ''
      const dialogue = DIALOGUE.test(audio)
      if (lv === 5) return { fit: 'fit', part: dialogue ? 'L5-1' : 'L5-2', past20 }
      if (dialogue) return { fit: 'fit', part: 'L6-3', past20 }
      // 한 글에 여러 문항이 묶인 것은 문항 앞에 번호("16.")가 붙어 있다
      if (/^\s*\d+\s*[.．、]/.test(x.q)) return { fit: 'fit', part: 'L6-2', past20 }
      return /一致|符合/.test(x.q)
        ? { fit: 'fit', part: 'L6-1', past20 }
        : { fit: 'near', part: 'L6-1', past20, note: '짧은 글 하나에 한 문항 — 3.0 1부분은 "내용과 맞는 것" 고르기' }
    }
    case 'read':
      if (x.sub === 'insert') return { fit: lv === 6 ? 'fit' : 'near', part: 'R6-2', past20 }
      return { fit: 'fit', part: lv === 6 ? 'R6-3' : 'R5-3', past20 }
    case 'fill':
      return { fit: 'near', part: lv === 6 ? 'R6-1' : 'R5-1', past20, note: '한 문장 빈칸 — 3.0은 지문 속 빈칸' }
    case 'cloze':
      return x.o.some((o) => o.includes('/'))
        ? { fit: 'near', part: lv === 6 ? 'R6-1' : 'R5-1', past20, note: '빈칸 여러 개를 한 번에 고르는 조합형 보기 — 3.0은 빈칸마다 따로' }
        : { fit: 'fit', part: lv === 6 ? 'R6-1' : 'R5-1', past20 }
    case 'order':
      // 3.0 5급 문장 배열은 A~E 다섯 문장
      if (sentenceCount(x.q) >= 5) return { fit: 'fit', part: 'R5-2', past20 }
      return { fit: 'near', part: 'R5-2', past20, note: '3문장 배열 — 3.0 5급은 5문장(A~E), 6급에는 배열 파트가 없음' }
    case 'bing':
      return { fit: 'old', past20, note: '병문 판별 — 2.0 6급 독해 1부분, 3.0에서 빠짐' }
    case 'build':
      return { fit: 'old', past20, note: '어순 배열 문장 완성 — 2.0 5급 쓰기 1부분, 3.0에서 빠짐' }
    default:
      return { fit: 'class', note: '수업 문법 연습' }
  }
}

export const FIT30_KO: Record<Fit30, string> = {
  fit: '3.0 형식',
  near: '3.0 연습용(옛 형식)',
  old: '2.0 형식(3.0에서 빠짐)',
  class: '수업 문법',
}

/** 문제 화면 머리에 붙이는 짧은 표시. 수업 문법은 표시하지 않는다(빈 문자열). */
export function badge30(t: Exam30Tag): string {
  if (t.fit === 'class') return ''
  if (t.fit === 'old') return t.past20 ? '2.0 기출 · 3.0에서 빠진 형식' : '2.0 형식 · 3.0에서 빠짐'
  if (!t.part) return FIT30_KO[t.fit]
  const p = PART30[t.part]
  const where = `${p.lv}급 ${SEC30_KO[p.sec]} ${p.no}부분 · ${p.name}`
  return t.fit === 'fit' ? `3.0 ${where}` : `3.0 ${where} 연습`
}

export interface Coverage30Row {
  part: Part30
  fit: number
  near: number
}

/** 문제은행 전체를 파트별로 셈 — 3.0 시험지 1회분을 채우려면 무엇이 모자란지 보기 위함 */
export function coverage30(bank: Record<string, Classifiable[]>): { rows: Coverage30Row[]; old: number; past20: number } {
  const rows = new Map<PartKey, Coverage30Row>(PARTS30.map((p) => [p.key, { part: p, fit: 0, near: 0 }]))
  let old = 0
  let past20 = 0
  for (const mode of EXAM_MODES) {
    for (const x of bank[mode] ?? []) {
      const t = classify30(mode, x)
      if (t.past20) past20++
      if (t.fit === 'old') old++
      if (!t.part) continue
      const r = rows.get(t.part)!
      if (t.fit === 'fit') r.fit += examWeight(t)
      else if (t.fit === 'near') r.near++
    }
  }
  return { rows: PARTS30.map((p) => rows.get(p.key)!), old, past20 }
}
