import { NextResponse } from 'next/server'
import { requireAuth, AuthError } from '@/lib/auth'
import { createServerClient } from '@/lib/supabase'

export const runtime = 'nodejs'

/**
 * 교수: 반 하나의 HSK 풀이 원자료 — 배포 과제 제출 + 학생이 보낸 문제 탭 풀이.
 * 유형 분류·집계는 화면에서 문항 은행으로 한다(문항 ID → 유형).
 */
export async function GET(req: Request) {
  let auth
  try {
    auth = await requireAuth('professor')
  } catch (err) {
    if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status })
    return NextResponse.json({ error: '인증 확인 실패' }, { status: 500 })
  }
  const classId = new URL(req.url).searchParams.get('classId') ?? ''
  if (!classId) return NextResponse.json({ error: '반을 골라 주세요.' }, { status: 400 })

  const supabase = createServerClient()
  const { data: cls } = await supabase.from('classes').select('id').eq('id', classId).eq('professor_id', auth.userId).maybeSingle()
  if (!cls) return NextResponse.json({ error: '내 반이 아니에요.' }, { status: 403 })

  const { data: sets } = await supabase.from('hsk_assignments').select('id, title').eq('class_id', classId)
  const setIds = (sets ?? []).map((s) => s.id)
  const titleOf = new Map((sets ?? []).map((s) => [s.id, s.title] as const))

  const [{ data: subs }, { data: reports }, { data: enrolls }] = await Promise.all([
    setIds.length
      ? supabase.from('hsk_assignment_submissions').select('assignment_id, student_id, answers, submitted_at').in('assignment_id', setIds)
      : Promise.resolve({ data: [] as { assignment_id: string; student_id: string; answers: unknown; submitted_at: string }[] }),
    supabase.from('hsk_practice_reports').select('student_id, title, answers, created_at').eq('class_id', classId),
    supabase.from('enrollments').select('student_id, profiles(name, student_id)').eq('class_id', classId),
  ])

  type Prof = { name: string | null; student_id: string | null } | null
  const students = (enrolls ?? [])
    .filter((e) => e.student_id !== auth.userId)
    .map((e) => {
      const p = (Array.isArray(e.profiles) ? e.profiles[0] : e.profiles) as Prof
      return { id: e.student_id, name: p?.name || '(이름 없음)', number: p?.student_id ?? null }
    })

  const records = [
    ...(subs ?? []).map((s) => ({
      source: 'assignment' as const,
      studentId: s.student_id,
      title: titleOf.get(s.assignment_id) ?? '배포 과제',
      at: s.submitted_at,
      answers: s.answers,
    })),
    ...(reports ?? []).map((r) => ({
      source: 'report' as const,
      studentId: r.student_id,
      title: r.title,
      at: r.created_at,
      answers: r.answers,
    })),
  ]

  return NextResponse.json({ students, records })
}
