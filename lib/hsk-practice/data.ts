'use client'

// HSK 연습 데이터 로더 — public/hsk-practice-data/*.json 을 브라우저에서 한 번만 받아 메모리에 둔다.
// (수백 KB 라 페이지 번들·RSC 페이로드에 넣지 않고 정적 파일로 캐시한다. 서비스워커의 정적 캐시 대상.)
import { useEffect, useState } from 'react'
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
}

export type HskDataName = keyof HskDataMap

// 데이터를 바꾸면 이 값을 올려 브라우저 캐시를 무효화한다.
const DATA_VERSION = '2026-11-13a'

const cache = new Map<HskDataName, Promise<unknown>>()

export function loadHskData<K extends HskDataName>(name: K): Promise<HskDataMap[K]> {
  let p = cache.get(name)
  if (!p) {
    p = fetch(`/hsk-practice-data/${name}.json?v=${DATA_VERSION}`).then((r) => {
      if (!r.ok) throw new Error(`HSK 데이터(${name}) 로드 실패: ${r.status}`)
      return r.json()
    })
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
