import { setRequestLocale } from 'next-intl/server'
import Nav from '@/components/landing/Nav'
import Hero from '@/components/landing/Hero'
import PartnerStrip from '@/components/landing/PartnerStrip'
import CoreValues from '@/components/landing/CoreValues'
import Demo3Pane from '@/components/landing/Demo3Pane'
import FlowSection from '@/components/landing/FlowSection'
import GamificationSection from '@/components/landing/GamificationSection'
import ProfessorSection from '@/components/landing/ProfessorSection'
import PartnersSection from '@/components/landing/PartnersSection'
import { CTASection, Footer } from '@/components/landing/CTAFooter'
import '@/components/landing/landing.css'

// 글꼴: 예전엔 next/font/google 로 빌드할 때 Noto Sans SC 를 내려받았는데, 이 글꼴은 파일 조각이 수백 개라
// Google Fonts 가 잠깐만 흔들려도 Vercel 빌드가 통째로 실패했다(module-not-found, 2026-11-17).
// → 빌드 때 받지 않고 브라우저가 Google Fonts 스타일시트로 받게 한다. landing.css 의 --hanzi/--mono 는
//   var(--font-noto-sc, 'Noto Sans SC') 처럼 이름으로 바로 이어지므로 화면은 그대로다.
const LANDING_FONTS =
  'https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;500;600;700;900&family=JetBrains+Mono:wght@400;500;600&display=swap'

interface Props {
  params: Promise<{ locale: string }>
}

export default async function LandingPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)

  return (
    <div className="landing-root">
      <link rel="stylesheet" href={LANDING_FONTS} precedence="default" />
      <Nav />
      <Hero />
      <PartnerStrip />
      <CoreValues />
      <Demo3Pane />
      <FlowSection />
      <GamificationSection />
      <ProfessorSection />
      <PartnersSection />
      <CTASection />
      <Footer />
    </div>
  )
}
