import { NextResponse } from 'next/server'
import { requireAuth, AuthError } from '@/lib/auth'
import { createServerClient } from '@/lib/supabase'

export const runtime = 'nodejs'

/**
 * 학생: HSK 오답 원자료 — 실전 HSK(quiz_mistakes, topic 'HSK…') + 배포 과제 제출 + 교수님께 보낸 풀이.
 * (문제 탭 오답은 hsk_progress 에 있어 화면이 직접 읽는다.) 유형 분류는 화면에서 문항 은행으로 한다.
 */
export async function GET() {
  let auth
  try {
    auth = await requireAuth()
  } catch (err) {
    if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status })
    return NextResponse.json({ error: '인증 확인 실패' }, { status: 500 })
  }
  const supabase = createServerClient()
  const [m, subs, reps] = await Promise.all([
    supabase
      .from('quiz_mistakes')
      .select('id, topic, prompt, options, chosen_index, answer_index, explanation, created_at')
      .eq('student_id', auth.userId)
      .ilike('topic', 'HSK%')
      .order('created_at', { ascending: false })
      .limit(200),
    supabase
      .from('hsk_assignment_submissions')
      .select('answers, submitted_at, hsk_assignments(title)')
      .eq('student_id', auth.userId)
      .order('submitted_at', { ascending: false })
      .limit(50),
    supabase
      .from('hsk_practice_reports')
      .select('answers, created_at, title')
      .eq('student_id', auth.userId)
      .order('created_at', { ascending: false })
      .limit(50),
  ])
  type Ans = { id: string; chosen: string | null; correct: boolean }
  const wrongOf = (a: unknown) => ((a as Ans[] | null) ?? []).filter((x) => !x.correct)
  const records = [
    ...(subs.data ?? []).map((s) => {
      const t = (Array.isArray(s.hsk_assignments) ? s.hsk_assignments[0] : s.hsk_assignments) as { title: string } | null
      return { source: 'assignment' as const, title: t?.title ?? '배포 과제', at: s.submitted_at, wrong: wrongOf(s.answers) }
    }),
    ...(reps.data ?? []).map((r) => ({ source: 'report' as const, title: r.title, at: r.created_at, wrong: wrongOf(r.answers) })),
  ]
  return NextResponse.json({ mistakes: m.data ?? [], records })
}
