'use client'

// HSK 연습 데이터 로더 — public/hsk-practice-data/*.json 을 브라우저에서 한 번만 받아 메모리에 둔다.
// (수백 KB 라 페이지 번들·RSC 페이로드에 넣지 않고 정적 파일로 캐시한다. 서비스워커의 정적 캐시 대상.)
import { useEffect, useState } from 'react'
import { mergeEditsInPlace, type QuestionEdit } from './edits'
import type {
  DictItem,
  GlossData,
  GrammarArticle,
  IdiomItem,
  QuestionBank,
  TrendItem,
  VocabItem,
} from './types'

export interface HskDataMap {
  vocab: VocabItem[]
  dict: DictItem[]
  trend: TrendItem[]
  idiom: IdiomItem[]
  gloss: GlossData
  questions: QuestionBank
  grammar: { articles: GrammarArticle[] }
  /** HSK 3.0 새 5·6급 단어 — [급수, 단어, 병음, 한국어 뜻, 영어 뜻, 기존 급수, 변화] */
  hsk30: { src: string; v: [number, string, string, string, string, number, 'n' | 's' | 'u' | 'd'][] }
  /** HSK 3.0 새 5·6급 단어 오리지널 예문 — 낱말 → [중국어 예문, 한국어 번역] */
  hsk30ex: { src: string; ex: Record<string, [string, string]> }
  /** 시험 전 꼭 볼 단어 묶음(바꿔 말하기 짝·빈칸 혼동어·서면어·주제 어휘·손글씨 혼동 한자·어순 문형) */
  hsk30focus: { src: string; sets: Focus30Set[] }
}

export interface Focus30Item {
  w: string
  py: string
  ko: string
  /** 시험에서 주의할 점 */
  note: string
  /** 예문·번역 */
  z: string
  k: string
  /** 헷갈리는 짝·비교 낱말 */
  vs: string
  /** 새 HSK 급수(0 = 단어표에 없는 구) */
  lv: number
  /** 손글씨 혼동 한자: 틀린 글자로 쓴 오답(있으면 '맞는 한자 고르기' 문제) */
  bad?: string[]
}

export interface Focus30Set {
  id: string
  title: string
  area: string
  desc: string
  items: Focus30Item[]
}

export type HskDataName = keyof HskDataMap

// 데이터를 바꾸면 이 값을 올려 브라우저 캐시를 무효화한다.
const DATA_VERSION = '2026-12-12'

const cache = new Map<HskDataName, Promise<unknown>>()

/** 인정한 답을 문항의 허용 답에 더한다(불러온 은행을 그대로 고침) */
export function mergeAccepted(bank: QuestionBank, ov: Record<string, string[]>) {
  Object.values(bank).forEach((qs) =>
    qs.forEach((q) => {
      const add = ov[q.id]
      if (add?.length) q.acc = [...new Set([...(q.acc ?? []), ...add])]
    }),
  )
}

/** 운영자가 방금 문제를 고치거나 되돌렸을 때 — 캐시를 비워 다음에 불러올 때 새 내용으로 */
export function resetQuestionCache() {
  cache.delete('questions')
}

/** 교수자가 방금 인정·취소한 답을 이미 불러온 은행에도 반영 */
export async function updateAcceptedLocal(qid: string, answer: string, on: boolean) {
  const p = cache.get('questions') as Promise<QuestionBank> | undefined
  if (!p) return
  const bank = await p.catch(() => null)
  if (!bank) return
  Object.values(bank).forEach((qs) =>
    qs.forEach((q) => {
      if (q.id !== qid) return
      const acc = new Set(q.acc ?? [])
      if (on) acc.add(answer)
      else acc.delete(answer)
      q.acc = [...acc]
    }),
  )
}

export function loadHskData<K extends HskDataName>(name: K): Promise<HskDataMap[K]> {
  let p = cache.get(name)
  if (!p) {
    p = fetch(`/hsk-practice-data/${name}.json?v=${DATA_VERSION}`).then((r) => {
      if (!r.ok) throw new Error(`HSK 데이터(${name}) 로드 실패: ${r.status}`)
      return r.json()
    })
    // 문항 은행에는 교수자가 '정답으로 인정'한 답을 허용 답(acc)에 합친다(실패하면 원본 그대로)
    if (name === 'questions') {
      p = p.then(async (bank) => {
        try {
          const r = await fetch('/api/hsk-practice/answer-overrides', { cache: 'no-store' })
          if (r.ok) {
            const j = (await r.json()) as { overrides?: Record<string, string[]>; edits?: Record<string, QuestionEdit> }
            // 운영자가 고친 정답·해설을 먼저, 그 위에 교수자가 인정한 답을 합친다
            mergeEditsInPlace(bank as QuestionBank, j.edits ?? {})
            mergeAccepted(bank as QuestionBank, j.overrides ?? {})
          }
        } catch {
          /* 로그인 전·오프라인 */
        }
        return bank
      })
    }
    p.catch(() => cache.delete(name))
    cache.set(name, p)
  }
  return p as Promise<HskDataMap[K]>
}

type Loaded<N extends HskDataName[]> = { [I in N[number]]: HskDataMap[I] }

/** 여러 데이터 파일을 함께 불러온다. 로딩 중이면 data=null. */
export function useHskData<N extends HskDataName[]>(...names: N) {
  const key = names.join(',')
  const [data, setData] = useState<Loaded<N> | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    const list = key.split(',') as HskDataName[]
    Promise.all(list.map((n) => loadHskData(n)))
      .then((vals) => {
        if (!alive) return
        const out = {} as Record<string, unknown>
        list.forEach((n, i) => (out[n] = vals[i]))
        setData(out as Loaded<N>)
      })
      .catch((e: unknown) => alive && setError(e instanceof Error ? e.message : '데이터를 불러오지 못했어요.'))
    return () => {
      alive = false
    }
  }, [key])

  return { data, error }
}
