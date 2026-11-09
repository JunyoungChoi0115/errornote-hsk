// 단어 뜻·병음 찾기 — 원본 HSK 사이트의 wordInfo / composeInfo / guessPinyin.
// 사전(VOCAB → DICT → 신조어 → 뜻풀이(GLOSS) → 성어) 순으로 찾고, 없으면 쪼개서 구성 뜻을 만든다.
import type { DictItem, GlossData, IdiomItem, TrendItem, VocabItem } from './types'

export interface WordSources {
  vocab: VocabItem[]
  dict?: DictItem[]
  trend?: TrendItem[]
  idiom?: IdiomItem[]
  gloss?: GlossData
}

export interface WordInfo {
  h: string
  p: string
  k: string
  pos: string
  inVocab: boolean
}

const PY_VOWEL = 'aeiouüvāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ'
const PY_SYL = new RegExp(
  `(zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])?(?:[${PY_VOWEL}]+)(?:ng(?![${PY_VOWEL}])|n(?![${PY_VOWEL}])|r(?![${PY_VOWEL}]))?`,
  'gi',
)

function splitPy(p: string, n: number): string[] | null {
  const sp = String(p || '').trim().split(/[\s'’\-·]+/).filter(Boolean)
  if (sp.length === n) return sp
  const m = String(p || '').replace(/[\s'’\-·]+/g, '').match(PY_SYL) || []
  return m.length === n ? m : null
}

const charMapCache = new WeakMap<object, Record<string, string>>()

function charPyMap(src: WordSources): Record<string, string> {
  const hit = charMapCache.get(src.vocab)
  if (hit) return hit
  const cnt: Record<string, Record<string, number>> = {}
  const add = (h: string, p: string) => {
    if (!h || !p) return
    const all = Array.from(String(h))
    const chars = all.filter((c) => /[㐀-鿿]/.test(c))
    if (chars.length !== all.length) return
    const sy = splitPy(p, chars.length)
    if (!sy) return
    chars.forEach((c, i) => {
      const y = sy[i].toLowerCase()
      ;(cnt[c] = cnt[c] || {})[y] = (cnt[c][y] || 0) + (chars.length === 1 ? 3 : 1)
    })
  }
  ;[src.vocab, src.dict ?? [], src.trend ?? [], src.idiom ?? []].forEach((arr) =>
    (arr as { h: string; p: string }[]).forEach((x) => add(x.h, x.p)),
  )
  const gloss = src.gloss?.gloss ?? {}
  Object.keys(gloss).forEach((h) => add(h, gloss[h].p))
  const map: Record<string, string> = {}
  const extra = src.gloss?.extra ?? {}
  Object.keys(extra).forEach((c) => {
    if (!cnt[c]) map[c] = extra[c]
  })
  Object.keys(cnt).forEach((c) => {
    map[c] = Object.entries(cnt[c]).sort((a, b) => b[1] - a[1])[0][0]
  })
  charMapCache.set(src.vocab, map)
  return map
}

function guessPinyin(src: WordSources, h: string, parts?: { h: string; p: string }[]): string {
  const map = charPyMap(src)
  const out: string[] = []
  const segs = parts || Array.from(h).map((c) => ({ h: c, p: '' }))
  for (const sg of segs) {
    if (sg.p) {
      out.push(sg.p)
      continue
    }
    for (const c of Array.from(sg.h)) {
      const y = map[c]
      if (!y) return ''
      out.push(y)
    }
  }
  return out.join(' ')
}

function exactInfo(src: WordSources, s: string): { p: string; k: string } | null {
  const v =
    src.vocab.find((x) => x.h === s) ||
    src.dict?.find((x) => x.h === s) ||
    src.trend?.find((x) => x.h === s) ||
    src.gloss?.gloss[s] ||
    src.idiom?.find((x) => x.h === s)
  return v && v.k ? v : null
}

function composeInfo(src: WordSources, h: string): WordInfo {
  const parts: { h: string; p: string; k: string }[] = []
  for (let i = 0; i < h.length; ) {
    let hit: { p: string; k: string } | null = null
    let len = 1
    for (let l = Math.min(6, h.length - i); l >= 1 && !hit; l--) {
      const r = exactInfo(src, h.substr(i, l))
      if (r) {
        hit = r
        len = l
      }
    }
    parts.push({ h: h.substr(i, len), p: hit ? hit.p : '', k: hit ? String(hit.k).split(/[,;]/)[0].trim() : '' })
    i += len
  }
  if (!parts.some((x) => x.k)) return { h, p: guessPinyin(src, h), k: '', pos: '', inVocab: false }
  return {
    h,
    p: parts.every((x) => x.p) ? parts.map((x) => x.p).join(' ') : guessPinyin(src, h, parts),
    k: '구성: ' + parts.map((x) => (x.k ? `${x.h}(${x.k})` : x.h)).join(' + '),
    pos: '',
    inVocab: false,
  }
}

export function wordInfo(src: WordSources, h: string): WordInfo {
  const v = src.vocab.find((x) => x.h === h)
  if (v) return { h, p: v.p, k: v.k, pos: v.pos || '', inVocab: true }
  const d = src.dict?.find((x) => x.h === h)
  if (d) return { h, p: d.p, k: d.k, pos: d.pos || '', inVocab: false }
  const t = src.trend?.find((x) => x.h === h)
  if (t) return { h, p: t.p, k: t.k, pos: t.pos || '', inVocab: false }
  const g = src.gloss?.gloss[h]
  if (g) return { h, p: g.p, k: g.k, pos: '', inVocab: false }
  const id = src.idiom?.find((x) => x.h === h)
  if (id) return { h, p: id.p, k: id.k, pos: '성어', inVocab: false }
  return composeInfo(src, h)
}

/** 병음 비교용 키(성조 제거·ü→v) */
export function pinKey(p: string): string {
  return String(p || '')
    .normalize('NFD')
    .replace(/ü/g, 'v')
    .replace(/[^a-z]/gi, '')
    .toLowerCase()
}
