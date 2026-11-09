'use client'

// HSK 연습 진도 훅 — 서버(hsk_progress)에서 불러오고, 바꿀 때마다 0.6초 뒤 한 번에 저장한다.
// 원본 사이트의 state + save() 와 같은 역할. 학습·정답 활동은 저장 요청에 실어
// errornote 연속 학습일·XP 와 합친다.
import { useCallback, useEffect, useRef, useState } from 'react'
import { normProgress } from './progress'
import type { HskProgress, WordbookEntry } from './types'

const SAVE_DELAY = 600

export function useHskProgress() {
  const [progress, setProgress] = useState<HskProgress | null>(null)
  const [error, setError] = useState<string | null>(null)
  const latest = useRef<HskProgress | null>(null)
  const pending = useRef<{ studied: boolean; correct: number }>({ studied: false, correct: 0 })
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    let alive = true
    fetch('/api/hsk-practice/progress', { cache: 'no-store' })
      .then(async (r) => {
        if (r.status === 401) throw new Error('로그인하면 진도가 저장돼요.')
        if (!r.ok) throw new Error('진도를 불러오지 못했어요.')
        return r.json()
      })
      .then((j) => {
        if (!alive) return
        const p = normProgress(j.data)
        latest.current = p
        setProgress(p)
      })
      .catch((e: Error) => {
        if (!alive) return
        setError(e.message)
        // 저장은 못 해도 화면은 쓸 수 있게 빈 진도로 시작
        const p = normProgress(null)
        latest.current = p
        setProgress(p)
      })
    return () => {
      alive = false
    }
  }, [])

  const flush = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
    const data = latest.current
    if (!data) return
    const activity = pending.current
    pending.current = { studied: false, correct: 0 }
    try {
      const r = await fetch('/api/hsk-practice/progress', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data, activity: activity.studied || activity.correct ? activity : undefined }),
        keepalive: true,
      })
      if (!r.ok && r.status !== 401) setError('진도를 저장하지 못했어요. 연결을 확인해 주세요.')
    } catch {
      setError('진도를 저장하지 못했어요. 연결을 확인해 주세요.')
    }
  }, [])

  // 페이지를 떠날 때 남은 저장을 보낸다
  useEffect(() => {
    const onHide = () => {
      if (timer.current) void flush()
    }
    window.addEventListener('pagehide', onHide)
    return () => {
      window.removeEventListener('pagehide', onHide)
      onHide()
    }
  }, [flush])

  /**
   * 진도를 바꾼다. fn 은 복사본을 직접 고쳐도 된다.
   * activity: 단어를 학습했으면 studied, 문제를 맞혔으면 correct 수.
   */
  const update = useCallback(
    (fn: (draft: HskProgress) => void, activity?: { studied?: boolean; correct?: number }) => {
      const base = latest.current
      if (!base) return
      const draft = structuredClone(base)
      fn(draft)
      latest.current = draft
      setProgress(draft)
      if (activity?.studied) pending.current.studied = true
      if (activity?.correct) pending.current.correct += activity.correct
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => void flush(), SAVE_DELAY)
    },
    [flush],
  )

  return { progress, error, update, flush }
}

/** errornote 단어장(vocabulary) — HSK 화면에서 담기/빼기 */
export function useWordbook() {
  const [items, setItems] = useState<WordbookEntry[] | null>(null)

  const reload = useCallback(async () => {
    try {
      const r = await fetch('/api/vocab?limit=200', { cache: 'no-store' })
      if (!r.ok) throw new Error()
      const j = await r.json()
      setItems(j.items ?? [])
    } catch {
      setItems([])
    }
  }, [])

  useEffect(() => {
    void reload()
  }, [reload])

  const has = useCallback((h: string) => !!items?.some((e) => e.chinese === h), [items])

  const add = useCallback(
    async (w: { h: string; p?: string; k?: string }) => {
      if (items?.some((e) => e.chinese === w.h)) return true
      const r = await fetch('/api/vocab', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chinese: w.h,
          pinyin: w.p || undefined,
          korean: w.k && !w.k.startsWith('구성:') ? w.k : undefined,
        }),
      })
      if (!r.ok) return false
      const j = await r.json()
      setItems((prev) => [j.item, ...(prev ?? [])])
      return true
    },
    [items],
  )

  const remove = useCallback(async (id: string) => {
    const r = await fetch(`/api/vocab/${id}`, { method: 'DELETE' })
    if (r.ok) setItems((prev) => (prev ?? []).filter((e) => e.id !== id))
    return r.ok
  }, [])

  return { items, has, add, remove, reload }
}
