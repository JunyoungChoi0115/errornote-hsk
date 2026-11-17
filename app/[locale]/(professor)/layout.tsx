import { getTranslations } from 'next-intl/server'
import { Link } from '@/i18n/routing'
import LogoutButton from '@/components/auth/LogoutButton'
import FeatureGate from '@/components/admin/FeatureGate'
import { getFeatureAccess, visibleLinks } from '@/lib/feature-access'

type NavKey =
  | 'dashboard'
  | 'classes'
  | 'live'
  | 'reports'
  | 'inbox'
  | 'marketplace'
  | 'dataExport'
  | 'apiKeys'
  | 'ltiPlatforms'
  | 'hskAssign'
  | 'writingReview'

const NAV: Array<{ href: string; key: NavKey; fallback: string }> = [
  { href: '/dashboard', key: 'dashboard', fallback: '대시보드' },
  { href: '/classes', key: 'classes', fallback: '수업 관리' },
  { href: '/hsk-assign', key: 'hskAssign', fallback: 'HSK 문제 배포' },
  { href: '/writing-review', key: 'writingReview', fallback: '작문 검토' },
  { href: '/live-class', key: 'live', fallback: '실시간 수업' },
  { href: '/reports', key: 'reports', fallback: '리포트' },
  { href: '/inbox', key: 'inbox', fallback: '알림함' },
  { href: '/marketplace', key: 'marketplace', fallback: '마켓플레이스' },
  { href: '/reports/export', key: 'dataExport', fallback: '데이터 내보내기' },
  { href: '/settings/api-keys', key: 'apiKeys', fallback: 'API 키' },
  { href: '/settings/lti', key: 'ltiPlatforms', fallback: 'LTI 연동' },
]

// 교수자 네비에만 있는 apiKeys / dataExport 는 messages 에 professor.* 로만 존재 (또는 student.dataExport 재사용).
// 누락 키는 fallback 으로 한국어 표시.
function safeT(t: (k: string) => string, key: string, fallback: string): string {
  try {
    const v = t(key)
    return v === key ? fallback : v
  } catch {
    return fallback
  }
}

export default async function ProfessorLayout({ children }: { children: React.ReactNode }) {
  const [t, tMeta, fa] = await Promise.all([
    getTranslations('nav.professor'),
    getTranslations('meta'),
    getFeatureAccess(),
  ])
  const nav = visibleLinks(NAV, fa.hiddenRoutes)

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center gap-3 border-b border-hairline bg-surface px-4 py-2">
        <Link href="/dashboard" className="text-sm font-bold text-blue">
          {tMeta('appName')}
        </Link>
        <nav className="hidden gap-1 sm:flex" aria-label={tMeta('appName')}>
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className="rounded-lg px-2 py-1 text-xs text-muted hover:bg-ivory hover:text-ink"
            >
              {safeT(t, n.key, n.fallback)}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <Link
            href="/learn"
            className="rounded-lg border border-hairline px-2 py-1 text-xs font-semibold text-bodytx hover:bg-ivory hover:text-ink"
            title="학생에게 보이는 화면을 그대로 열어 봐요"
          >
            👀 <span className="hidden sm:inline">학생 화면 보기</span><span className="sm:hidden">학생 화면</span>
          </Link>
          <a href="/change-password" className="rounded-lg px-2 py-1 text-xs text-muted hover:bg-ivory hover:text-ink" title="비밀번호 변경">
            <span className="hidden sm:inline">비밀번호 변경</span>
            <span className="sm:hidden" aria-label="비밀번호 변경">🔒</span>
          </a>
          <LogoutButton compact />
        </div>
      </header>
      {/* 휴대폰: 상단 메뉴가 숨으므로 가로로 밀어 보는 메뉴 줄을 따로 둔다 */}
      <nav
        className="flex gap-1 overflow-x-auto border-b border-hairline bg-surface px-3 py-1.5 sm:hidden"
        style={{ scrollbarWidth: 'none' }}
        aria-label="교수자 메뉴"
      >
        {nav.map((n) => (
          <Link
            key={n.href}
            href={n.href}
            className="shrink-0 rounded-full border border-hairline px-3 py-1 text-xs font-semibold text-bodytx hover:bg-ivory hover:text-ink"
          >
            {safeT(t, n.key, n.fallback)}
          </Link>
        ))}
      </nav>
      <main className="flex min-h-0 flex-1 flex-col">
        <FeatureGate
          hiddenRoutes={fa.hiddenRoutes}
          adminOnlyRoutes={fa.adminOnlyRoutes}
          isAdmin={fa.unlocked}
          canUnlock={fa.isAdmin && !fa.unlocked}
          homeHref="/dashboard"
        >
          {children}
        </FeatureGate>
      </main>
    </div>
  )
}
