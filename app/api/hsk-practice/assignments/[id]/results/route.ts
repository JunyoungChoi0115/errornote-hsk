import { NextResponse } from 'next/server'
import { requireAuth, AuthError } from '@/lib/auth'
import { createServerClient } from '@/lib/supabase'

export const runtime = 'nodejs'

type Ctx = { params: Promise<{ id: string }> }

/**
 * 교수: 세트 결과 — 수강생별 점수(미제출 포함), 문항별 정답률.
 * RLS: 본인 반 세트·제출·수강생 프로필만 보인다.
 */
export async function GET(_req: Request, props: Ctx) {
  let auth
  try {
    auth = await requireAuth('professor')
  } catch (err) {
    if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status })
    return NextResponse.json({ error: '인증 확인 실패' }, { status: 500 })
  }
  const { id } = await props.params
  const supabase = createServerClient()
  const { data: a } = await supabase
    .from('hsk_assignments')
    .select('id, class_id, title, question_ids, due_date, created_at')
    .eq('id', id)
    .eq('professor_id', auth.userId)
    .maybeSingle()
  if (!a) return NextResponse.json({ error: '세트를 찾을 수 없어요.' }, { status: 404 })

  const [{ data: subs }, { data: enrolls }] = await Promise.all([
    supabase.from('hsk_assignment_submissions').select('student_id, answers, score, total, submitted_at').eq('assignment_id', id),
    supabase.from('enrollments').select('student_id, profiles(name, student_id)').eq('class_id', a.class_id),
  ])

  type Ans = { id: string; chosen: string | null; correct: boolean }
  const perQ = new Map<string, { correct: number; answered: number; picks: Record<string, number> }>()
  a.question_ids.forEach((qid) => perQ.set(qid, { correct: 0, answered: 0, picks: {} }))
  ;(subs ?? []).forEach((s) =>
    ((s.answers as unknown as Ans[]) ?? []).forEach((x) => {
      const q = perQ.get(x.id)
      if (!q) return
      if (x.chosen !== null) {
        q.answered++
        q.picks[x.chosen] = (q.picks[x.chosen] ?? 0) + 1
      }
      if (x.correct) q.correct++
    }),
  )

  type SubRow = { student_id: string; score: number; total: number; submitted_at: string; answers: unknown }
  const subMap = new Map<string, SubRow>((subs ?? []).map((s) => [s.student_id, s as SubRow] as const))
  type Prof = { name: string | null; student_id: string | null } | null
  const students = (enrolls ?? [])
    .filter((e) => e.student_id !== auth.userId)
    .map((e) => {
      const p = (Array.isArray(e.profiles) ? e.profiles[0] : e.profiles) as Prof
      const s = subMap.get(e.student_id)
      return {
        studentId: e.student_id,
        name: p?.name || '(이름 없음)',
        number: p?.student_id ?? null,
        score: s?.score ?? null,
        total: s?.total ?? a.question_ids.length,
        submittedAt: s?.submitted_at ?? null,
        // 교수가 학생이 고른 답을 결과지로 다시 볼 수 있게
        answers: (s?.answers as Ans[] | undefined) ?? null,
      }
    })
    .sort((x, y) => (y.score ?? -1) - (x.score ?? -1))

  const submitted = students.filter((s) => s.score !== null)
  const avg = submitted.length ? submitted.reduce((t, s) => t + (s.score ?? 0), 0) / submitted.length : null

  return NextResponse.json({
    assignment: a,
    summary: { enrolled: students.length, submitted: submitted.length, average: avg, total: a.question_ids.length },
    students,
    questions: a.question_ids.map((qid) => ({ id: qid, ...perQ.get(qid)! })),
  })
}
