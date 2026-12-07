'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocale } from 'next-intl'
import { Link, getPathname } from '@/i18n/routing'
import { txFor } from '@/lib/ui-i18n'

export default function GuestStart() {
  const locale = useLocale()
  const tx = txFor(locale)
  const [error, setError] = useState<string | null>(null)
  const started = useRef(false)

  const start = useCallback(async () => {
    setError(null)
    try {
      const res = await fetch('/api/auth/guest', { method: 'POST' })
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string }
        setError(body.error ?? 'failed')
        return
      }
      // 새 세션 쿠키로 서버 화면을 다시 그리도록 전체 이동
      window.location.replace(getPathname({ href: '/learn', locale }))
    } catch {
      setError('failed')
    }
  }, [locale])

  useEffect(() => {
    if (started.current) return // 개발 모드의 이중 실행으로 계정이 두 개 생기지 않게
    started.current = true
    void start()
  }, [start])

  const message =
    error === 'limit'
      ? tx('오늘 게스트 체험 인원이 다 찼어요. 내일 다시 시도해 주세요.', 'Guest spots are full for today. Please try again tomorrow.', '今天的游客名额已满，请明天再试。')
      : error === 'disabled'
        ? tx('지금은 게스트 체험을 운영하지 않아요.', 'Guest access is currently turned off.', '目前未开放游客体验。')
        : tx('게스트로 들어가지 못했어요.', 'Could not start a guest session.', '无法以游客身份进入。')

  return (
    <div className="w-full max-w-sm space-y-4 rounded-xl border border-hairline bg-surface p-6 text-center">
      <h1 className="text-lg font-bold text-ink">errornote</h1>
      {error ? (
        <>
          <p className="text-sm text-ink" role="alert">{message}</p>
          <div className="flex justify-center gap-4 text-sm font-semibold text-ink underline">
            <button type="button" onClick={() => void start()}>
              {tx('다시 시도', 'Try again', '重试')}
            </button>
            <Link href="/login">{tx('로그인 화면', 'Log in', '登录页')}</Link>
          </div>
        </>
      ) : (
        <p className="text-sm text-ink" role="status">
          {tx('게스트로 들어가는 중…', 'Entering as a guest…', '正在以游客身份进入…')}
        </p>
      )}
    </div>
  )
}
