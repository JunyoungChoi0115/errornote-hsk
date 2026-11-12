import Link from 'next/link'
import { getFeatureAccess, visibleLinks } from '@/lib/feature-access'
import { getCurrentUser } from '@/lib/auth';
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { createServerClient } from '@/lib/supabase'
import Card from '@/components/ui/Card'
import DeleteClassButton from '@/components/professor/DeleteClassButton'
import { loadClassHskSummaries } from '@/lib/class-hsk-stats'

// 교수자 수업 상세 — 수강생 HSK 학습 현황(무료 모드 기준: 단어 카드·문제·HSK 과제).
// 예전 AI 오류 카드 기반 표(세션·오류·화석화)는 무료 모드에서 늘 0이라 HSK 학습 지표로 바꿨다(2026-11-12).
// /classes/[classId] 자체는 이 창 신규 생성. assignments/ live/ 하위 경로는 타 창 소유.

interface ClassInfo {
  id: string
  name: string
  semester: string
  is_active: boolean
  current_grammar_focus: string | null
  invite_code: string
}

async function loadClassInfo(classId: string, userId: string): Promise<ClassInfo | null> {
  const supabase = createServerClient()
  const { data } = await supabase
    .from('classes')
    .select('id, name, semester, is_active, current_grammar_focus, invite_code')
    .eq('id', classId)
    .eq('professor_id', userId)
    .maybeSingle()
  return (data as ClassInfo | null) ?? null
}

export default async function ClassDetailPage(
  props: {
    params: Promise<{ classId: string }>
  }
) {
  const params = await props.params;
  const t = await getTranslations('pages.professor.classDetail')
  const user = await getCurrentUser()
  if (!user) return null

  // 반 정보와 학생 목록은 서로 독립이므로 병렬 조회로 순차 왕복을 제거한다.
  // (반이 없거나 소유자가 아니면 notFound — 이 드문 경우엔 students 결과만 버려진다.)
  const [info, fa] = await Promise.all([
    loadClassInfo(params.classId, user.id),
    getFeatureAccess(),
  ])
  if (!info) notFound()
  // 소유 확인 뒤에만 학생 학습 데이터를 읽는다
  const sum = (await loadClassHskSummaries([info.id], t('nameAnonymous'))).get(info.id)!
  const students = sum.students
  const pct = (v: number | null) => (v == null ? '—' : `${Math.round(v * 100)}%`)

  return (
    <main className="mx-auto w-full max-w-5xl space-y-5 p-4">
      <p className="text-xs text-muted">
        <Link href="/dashboard" className="hover:underline">
          {t('breadcrumbDashboard')}
        </Link>{' '}
        › {info.name}
      </p>

      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h1 className="text-lg font-bold text-ink">
            {info.name}{' '}
            <span className="text-sm font-normal text-muted">({info.semester})</span>
          </h1>
          {info.current_grammar_focus && (
            <p className="mt-1 text-xs text-blue-dark">
              {t('thisWeekPoint', { focus: info.current_grammar_focus })}
            </p>
          )}
        </div>
        <div className="flex items-center gap-3 text-xs">
          <span className="font-mono text-muted">
            {t('inviteCode', { code: info.invite_code })}
          </span>
          {visibleLinks(
            [
              { href: `/classes/${info.id}/assignments`, label: '과제' },
              { href: `/classes/${info.id}/rubrics`, label: '루브릭' },
              { href: `/classes/${info.id}/live`, label: '실시간' },
              { href: `/classes/${info.id}/corpus`, label: t('corpusLink') },
              { href: `/reports?classId=${info.id}`, label: t('reportsLink') },
              { href: `/classes/${info.id}/goals`, label: t('goalsLink') },
            ],
            fa.hiddenRoutes,
          ).map((l) => (
            <Link key={l.href} href={l.href} className="text-blue hover:underline">
              {l.label}
            </Link>
          ))}
          {!info.invite_code.startsWith('SELF-') && (
            <DeleteClassButton classId={info.id} name={info.name} studentCount={students.length} redirectTo="/classes" />
          )}
        </div>
      </header>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="card-pop p-3">
          <p className="text-xs text-muted">수강생</p>
          <p className="mt-1 text-lg font-bold text-ink">{students.length}명</p>
          <p className="text-[11px] text-muted">이번 주 학습 {sum.activeThisWeek}명</p>
        </Card>
        <Card className="card-pop p-3">
          <p className="text-xs text-muted">이번 주 푼 문제</p>
          <p className="mt-1 text-lg font-bold text-ink">{sum.weekQuiz}문항</p>
          <p className="text-[11px] text-muted">정답률 {pct(sum.weekAccuracy)}</p>
        </Card>
        <Card className="card-pop p-3">
          <p className="text-xs text-muted">이번 주 단어 학습</p>
          <p className="mt-1 text-lg font-bold text-ink">{students.reduce((a, s) => a + s.weekLearn, 0)}장</p>
          <p className="text-[11px] text-muted">새 단어 + 복습</p>
        </Card>
        <Card className="card-pop p-3">
          <p className="text-xs text-muted">HSK 과제</p>
          <p className="mt-1 text-lg font-bold text-ink">{sum.assignmentCount}개</p>
          <Link href="/hsk-assign" className="text-[11px] text-blue hover:underline">
            문제 배포하기 →
          </Link>
        </Card>
      </section>

      {sum.weakModes.length > 0 && (
        <Card className="p-3">
          <p className="text-xs font-semibold text-bodytx">반 전체가 약한 유형</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {sum.weakModes.map((m) => (
              <span key={m.mode} className="rounded-full bg-gold-soft px-2.5 py-1 text-xs text-gold-dark">
                {m.label} · 정답률 {pct(m.rate)} <span className="text-muted">({m.seen}문항)</span>
              </span>
            ))}
          </div>
          <p className="mt-1.5 text-[11px] text-muted">이 유형으로 HSK 과제를 내면 복습에 좋아요.</p>
        </Card>
      )}

      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-bodytx">{t('sectionStudents')}</h2>
        {students.length === 0 ? (
          <p className="rounded-xl2 border border-dashed border-hairline bg-surface p-8 text-center text-sm text-muted">
            {t('emptyStudents', { code: info.invite_code })}
          </p>
        ) : (
          <Card className="overflow-x-auto">
            <table className="min-w-full whitespace-nowrap text-xs">
              <thead className="bg-ivory text-muted">
                <tr>
                  <th className="px-3 py-2 text-left font-medium">학생</th>
                  <th className="px-3 py-2 text-right font-medium">이번 주 단어</th>
                  <th className="px-3 py-2 text-right font-medium">이번 주 문제</th>
                  <th className="px-3 py-2 text-right font-medium">전체 정답률</th>
                  <th className="px-3 py-2 text-left font-medium">약한 유형</th>
                  <th className="px-3 py-2 text-right font-medium">익힌 단어</th>
                  <th className="px-3 py-2 text-right font-medium">오답</th>
                  <th className="px-3 py-2 text-right font-medium">연속</th>
                  <th className="px-3 py-2 text-right font-medium">과제 제출</th>
                  <th className="px-3 py-2 text-left font-medium">마지막 학습</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => {
                  const idle = !s.lastActive
                  return (
                    <tr key={s.id} className={`border-t border-hairline ${idle ? 'text-muted' : ''}`}>
                      <td className="px-3 py-2 font-medium text-ink">{s.name}</td>
                      <td className="px-3 py-2 text-right text-bodytx">{s.weekLearn}</td>
                      <td className="px-3 py-2 text-right text-bodytx">
                        {s.weekQuiz}
                        {s.weekQuiz > 0 && <span className="ml-1 text-muted">({pct(s.weekCorrect / s.weekQuiz)})</span>}
                      </td>
                      <td className="px-3 py-2 text-right text-bodytx">{pct(s.accuracy)}</td>
                      <td className="px-3 py-2">
                        {s.weakest ? (
                          <span className="rounded bg-gold-soft px-1.5 py-0.5 text-gold-dark">
                            {s.weakest.label} {pct(s.weakest.rate)}
                          </span>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-right text-bodytx">
                        {s.words}
                        {s.matureWords > 0 && <span className="ml-1 text-muted">(완숙 {s.matureWords})</span>}
                      </td>
                      <td className="px-3 py-2 text-right text-bodytx">{s.wrongCount}</td>
                      <td className="px-3 py-2 text-right text-bodytx">{s.streak > 0 ? `${s.streak}일` : '—'}</td>
                      <td className="px-3 py-2 text-right text-bodytx">
                        {sum.assignmentCount > 0 ? `${s.submitted}/${sum.assignmentCount}` : '—'}
                        {s.avgScore != null && <span className="ml-1 text-muted">({pct(s.avgScore)})</span>}
                      </td>
                      <td className="px-3 py-2">{s.lastActive ?? '아직 없음'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </Card>
        )}
        <p className="text-[11px] text-muted">
          단어 카드·HSK 문제·HSK 과제 기록으로 계산해요. 이번 주 = 오늘 포함 최근 7일.
        </p>
      </section>
    </main>
  )
}
