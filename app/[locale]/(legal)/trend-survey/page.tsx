// 신조어 예문 원어민 확인 설문 — 공개 페이지(로그인 불필요). 링크를 원어민에게 공유해 사용.
import type { Metadata } from 'next'
import TrendSurvey from '@/components/hsk-practice/TrendSurvey'

export const metadata: Metadata = {
  title: '新词例句确认 · 母语者问卷',
  robots: { index: false },
}

export default function TrendSurveyPage() {
  return <TrendSurvey />
}
