import Link from 'next/link'
import { getFeatureAccess } from '@/lib/feature-access'
import { routeHidden } from '@/lib/features'
import { getCurrentUser } from '@/lib/auth';
import { getTranslations } from 'next-intl/server'
import { createServerClient } from '@/lib/supabase'
import Card from '@/components/ui/Card'
import DeleteClassButton from '@/components/professor/DeleteClassButton'
import { loadClassHskSummaries } from '@/lib/class-hsk-stats'
import type { FossilizationAlert, ReportMetrics } from '@/types/professor-reports'
// 2026-11-12: AI 오류 카드 기반 지표(세션·오류·화석화)는 무료 모드에서 늘 0이라 HSK 학습 지표로 바꿨다.

// 교수자 홈 — 수업 요약 + 최근 주간 리포트 + 화석화 경고.
// 이 파일은 feat/phase2-marketplace-dashboard 창 전용으로 대폭 확장되어 있다.

interface ClassRow {
  id: string
  name: string
  semester: string
  invite_code: string
  is_active: boolean
  current_grammar_focus: string | null
  enrollments: { count: number }[]
}

interface LatestReportRow {
  id: string
  class_id: string
  week_start: string
  next_class_suggestion: string | null
  metrics: Partial<ReportMetrics> | null
  fossilization_alerts: FossilizationAlert[] | null
}

async function loadClasses(userId: string): Promise<ClassRow[]> {
  const supabase = createServerClient()
  const { data } = await supabase
    .from('classes')
    .select(
      'id, name, semester, invite_code, is_active, current_grammar_focus, enrollments(count)'
    )
    .eq('professor_id', userId)
    .not('invite_code', 'like', 'SELF-%') // 개인 학습 반은 운영자 화면에서만
    .order('semester', { ascending: false })
  return (data as ClassRow[] | null) ?? []
}

async function loadLatestReports(userId: string): Promise<Map<string, LatestReportRow>> {
  const supabase = createServerClient()
  const { data } = await supabase
    .from('professor_reports')
    .select('id, class_id, week_start, next_class_suggestion, metrics, fossilization_alerts')
    .eq('professor_id', userId)
    .order('week_start', { ascending: false })
  const out = new Map<string, LatestReportRow>()
  for (const row of (data ?? []) as LatestReportRow[]) {
    if (!out.has(row.class_id)) out.set(row.class_id, row)
  }
  return out
}

function formatDate(iso: string): string {
  const d = new Date(iso)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export default async function DashboardPage() {
  const t = await getTranslations('pages.professor.dashboard')
  const user = await getCurrentUser()
  if (!user) return null

  // classes 와 latestReports 는 서로 독립이므로 병렬로 먼저 조회한다(순차 왕복 제거).
  // fossilByClass 만 classes 로 얻은 classIds 에 의존하므로 그 뒤에 조회한다.
  const [classes, latestReports, fa] = await Promise.all([
    loadClasses(user.id),
    loadLatestReports(user.id),
    getFeatureAccess(),
  ])
  const shown = (href: string) => !routeHidden(href, fa.hiddenRoutes)
  // 학생이 보낸 결과지 중 아직 안 연 것
  const { count: newReports } = await createServerClient()
    .from('hsk_practice_reports')
    .select('id', { count: 'exact', head: true })
    .is('viewed_at', null)
  const classIds = classes.map(c => c.id)
  // loadClasses 가 professor_id 로 걸렀으므로 본인 반만 들어온다
  const hsk = await loadClassHskSummaries(classIds)
  const pct = (v: number | null) => (v == null ? '—' : `${Math.round(v * 100)}%`)

  const totalStudents = classes.reduce((sum, c) => sum + (c.enrollments[0]?.count ?? 0), 0)
  const allHsk = [...hsk.values()]
  const activeWeek = allHsk.reduce((a, h) => a + h.activeThisWeek, 0)
  const weekQuiz = allHsk.reduce((a, h) => a + h.weekQuiz, 0)
  const weekCorrect = allHsk.reduce((a, h) => a + h.students.reduce((x, st) => x + st.weekCorrect, 0), 0)

  return (
    <main className="mx-auto w-full max-w-5xl space-y-5 p-4">
      <div className="flex items-baseline justify-between">
        <h1 className="text-lg font-bold text-ink">{t('title')}</h1>
        {shown('/marketplace') && (
          <Link href="/marketplace" className="text-xs text-blue hover:underline">
            {t('marketplace')}
          </Link>
        )}
      </div>

      {!!newReports && (
        <Link
          href="/hsk-assign?tab=reports"
          className="flex items-center gap-3 rounded-xl2 border-2 border-seal/40 bg-seal-soft/40 p-3 hover:border-seal"
        >
          <span className="text-2xl" aria-hidden>📄</span>
          <span className="min-w-0 flex-1">
            <b className="block text-sm text-ink">학생이 보낸 결과지 {newReports}건이 새로 왔어요</b>
            <span className="text-xs text-bodytx">결과지(PDF)와 유형 분석을 바로 볼 수 있어요</span>
          </span>
          <span className="text-sm font-semibold text-seal">보기 →</span>
        </Link>
      )}

      <section className="grid gap-3 sm:grid-cols-3">
        <Card className="p-4">
          <p className="text-xs text-muted">{t('statActiveClasses')}</p>
          <p className="mt-1 text-xl font-bold text-ink">
            {t('statActiveClassesUnit', { count: classes.length })}
          </p>
          <p className="text-xs text-muted">
            {t('statActiveClassesActive', { count: classes.filter(c => c.is_active).length })}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted">{t('statTotalStudents')}</p>
          <p className="mt-1 text-xl font-bold text-ink">
            {t('statPeopleUnit', { count: totalStudents })}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted">이번 주 학습</p>
          <p className="mt-1 text-xl font-bold text-ink">{activeWeek}명</p>
          <p className="text-xs text-muted">
            문제 {weekQuiz}문항 · 정답률 {pct(weekQuiz > 0 ? weekCorrect / weekQuiz : null)}
          </p>
        </Card>
      </section>

      <section className="space-y-2">
        <div className="flex items-baseline justify-between">
          <h2 className="text-sm font-semibold text-bodytx">{t('sectionTitle')}</h2>
          {shown('/reports') && (
            <Link href="/reports" className="text-xs text-blue hover:underline">
              {t('reportsAll')}
            </Link>
          )}
        </div>

        {classes.length === 0 ? (
          <p className="rounded-xl2 border border-dashed border-hairline bg-surface p-8 text-center text-sm text-muted">
            {t('emptyClasses')}
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
            {classes.map(c => {
              const latest = latestReports.get(c.id)
              const h = hsk.get(c.id)
              const studentCount = c.enrollments[0]?.count ?? 0
              return (
                <Card key={c.id} className="card-pop p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        href={`/classes/${c.id}`}
                        className="block truncate font-semibold text-ink hover:underline"
                      >
                        {c.name}
                      </Link>
                      <p className="mt-0.5 text-xs text-muted">{c.semester}</p>
                    </div>
                    {!c.is_active && (
                      <span className="shrink-0 rounded-full bg-hairline px-2 py-0.5 text-xs text-muted">
                        {t('ended')}
                      </span>
                    )}
                  </div>

                  <dl className="mt-3 grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <dt className="text-muted">{t('colStudents')}</dt>
                      <dd className="font-semibold text-ink">
                        {t('statPeopleUnit', { count: studentCount })}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted">이번 주 학습</dt>
                      <dd className="font-semibold text-ink">{h?.activeThisWeek ?? 0}명</dd>
                    </div>
                    <div>
                      <dt className="text-muted">이번 주 문제</dt>
                      <dd className="font-semibold text-ink">
                        {h?.weekQuiz ?? 0}
                        <span className="ml-1 font-normal text-muted">({pct(h?.weekAccuracy ?? null)})</span>
                      </dd>
                    </div>
                  </dl>

                  {c.current_grammar_focus && (
                    <p className="mt-3 rounded-lg bg-blue-soft px-2 py-1 text-xs text-blue-dark">
                      {t('thisWeekPoint', { focus: c.current_grammar_focus })}
                    </p>
                  )}

                  {h && h.weakModes[0] && (
                    <p className="mt-2 rounded-lg bg-gold-soft px-2 py-1 text-xs text-gold-dark">
                      약한 유형: {h.weakModes.map((m) => `${m.label} ${pct(m.rate)}`).join(' · ')}
                    </p>
                  )}

                  {latest && shown('/reports') && (
                    <div className="mt-3 rounded-xl2 border border-hairline bg-ivory p-2">
                      <p className="text-[10px] font-semibold uppercase text-muted">
                        {t('recentReport', { date: formatDate(latest.week_start) })}
                      </p>
                      <p className="mt-1 line-clamp-2 text-xs text-bodytx">
                        {latest.next_class_suggestion || t('suggestionEmpty')}
                      </p>
                      <Link
                        href={`/reports/${latest.id}`}
                        className="mt-1 inline-block text-[11px] text-blue hover:underline"
                      >
                        {t('detail')}
                      </Link>
                    </div>
                  )}

                  <div className="mt-3 flex items-center gap-3 text-xs">
                    <Link
                      href={`/classes/${c.id}`}
                      className="text-blue hover:underline"
                    >
                      {t('studentsLink')}
                    </Link>
                    {shown(`/classes/${c.id}/corpus`) && (
                      <Link
                        href={`/classes/${c.id}/corpus`}
                        className="text-blue hover:underline"
                      >
                        {t('corpusLink')}
                      </Link>
                    )}
                    <span className="ml-auto font-mono text-[11px] text-muted">
                      {c.invite_code}
                    </span>
                  </div>
                  {!c.invite_code.startsWith('SELF-') && (
                    <div className="mt-2 flex justify-end border-t border-hairline pt-2">
                      <DeleteClassButton classId={c.id} name={c.name} studentCount={studentCount} />
                    </div>
                  )}
                </Card>
              )
            })}
          </div>
        )}
      </section>
    </main>
  )
}
