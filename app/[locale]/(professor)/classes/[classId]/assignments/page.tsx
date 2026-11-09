import Link from 'next/link'
import { getCurrentUser } from '@/lib/auth';
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { createServerClient } from '@/lib/supabase'
import { listAssignmentsForClass, listMyRubrics } from '@/lib/assignments'
import AssignmentList from './AssignmentList'

interface ClassRow {
  id: string
  name: string
  semester: string
}

async function loadClass(classId: string, userId: string): Promise<ClassRow | null> {
  const supabase = createServerClient()
  const { data } = await supabase
    .from('classes')
    .select('id, name, semester')
    .eq('id', classId)
    .eq('professor_id', userId)
    .maybeSingle()
  return (data as ClassRow | null) ?? null
}

export default async function AssignmentsPage(
  props: {
    params: Promise<{ classId: string }>
  }
) {
  const params = await props.params;
  const t = await getTranslations('pages.professor.assignments')
  const user = await getCurrentUser()
  if (!user) return null

  const classInfo = await loadClass(params.classId, user.id)
  if (!classInfo) notFound()

  const [assignments, rubrics] = await Promise.all([
    listAssignmentsForClass(params.classId),
    listMyRubrics(user.id),
  ])

  return (
    <main className="mx-auto w-full max-w-4xl space-y-5 p-4">
      <div className="flex items-baseline justify-between">
        <div>
          <p className="text-xs text-muted">
            <Link href="/dashboard" className="hover:underline">
              {t('breadcrumbDashboard')}
            </Link>{' '}
            › {t('breadcrumbAssignments')}
          </p>
          <h1 className="text-lg font-bold text-ink">
            {classInfo.name}{' '}
            <span className="text-sm font-normal text-muted">({classInfo.semester})</span>
          </h1>
        </div>
        <Link
          href={`/classes/${classInfo.id}/rubrics`}
          className="text-xs text-blue hover:underline"
        >
          {t('rubricsLink')}
        </Link>
      </div>

      <Link
        href={`/hsk-assign?class=${classInfo.id}`}
        className="flex items-center gap-3 rounded-xl2 border border-hairline bg-surface p-4 hover:border-seal"
      >
        <span className="text-2xl" aria-hidden>
          📮
        </span>
        <span className="min-w-0 flex-1">
          <b className="block text-ink">HSK 문제 과제 배포</b>
          <span className="text-xs text-muted">
            HSK 문제은행에서 유형·급수·문항 수를 골라 이 반에 과제로 내요. 학생 &apos;과제&apos; 탭에 나타나고 PDF로도 받을 수 있어요.
          </span>
        </span>
        <span className="text-sm font-semibold text-seal">배포 →</span>
      </Link>

      <AssignmentList
        classId={params.classId}
        initialAssignments={assignments}
        rubrics={rubrics}
      />
    </main>
  )
}
