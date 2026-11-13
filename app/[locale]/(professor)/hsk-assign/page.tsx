import { createServerClient } from '@/lib/supabase'
import { getCurrentUser } from '@/lib/auth'
import HskProfessorHub from '@/components/hsk-practice/HskProfessorHub'
import type { ProfClass } from '@/components/hsk-practice/HskAssignClient'

// 교수: HSK 문제 유형을 골라 반 학생들에게 배포하고 결과를 본다.
export default async function HskAssignPage(props: { searchParams: Promise<{ class?: string; tab?: string; report?: string }> }) {
  const sp = await props.searchParams
  const user = await getCurrentUser()
  if (!user) return null
  const supabase = createServerClient()
  const { data } = await supabase
    .from('classes')
    .select('id, name, semester, invite_code')
    .eq('professor_id', user.id)
    .order('semester', { ascending: false })
  // 가입 시 자동으로 생기는 개인용 반(SELF-…)은 배포 대상에서 뺀다
  const classes: ProfClass[] = (data ?? [])
    .filter((c) => !String(c.invite_code ?? '').startsWith('SELF-'))
    .map((c) => ({ id: c.id, name: c.name, semester: c.semester }))
  return (
    <div className="p-4">
      <HskProfessorHub classes={classes} initialClassId={sp.class} initialTab={sp.tab} initialReportId={sp.report} />
    </div>
  )
}
