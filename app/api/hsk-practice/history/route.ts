import { NextResponse } from 'next/server'
import { requireAuth, AuthError } from '@/lib/auth'
import { createServerClient } from '@/lib/supabase'

export const runtime = 'nodejs'

type Ans = { id: string; chosen: string | null; correct: boolean }

/**
 * 학생: 내 풀이 이력 — 교수님께 보낸 풀이 + 제출한 배포 과제(고른 답 포함, 본인 것만).
 * RLS 가 본인 행만 돌려주고, 여기서도 student_id 로 한 번 더 거른다. 각각 최근 50건.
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
  const [reps, subs] = await Promise.all([
    supabase
      .from('hsk_practice_reports')
      .select('id, title, score, total, created_at, answers')
      .eq('student_id', auth.userId)
      .order('created_at', { ascending: false })
      .limit(50),
    supabase
      .from('hsk_assignment_submissions')
      .select('id, score, total, submitted_at, answers, hsk_assignments(title)')
      .eq('student_id', auth.userId)
      .order('submitted_at', { ascending: false })
      .limit(50),
  ])
  if (reps.error || subs.error) {
    console.error('[api/hsk-practice/history]', reps.error || subs.error)
    return NextResponse.json({ error: '불러오지 못했어요' }, { status: 500 })
  }
  const arr = (a: unknown) => (Array.isArray(a) ? (a as Ans[]) : [])
  const items = [
    ...(reps.data ?? []).map((r) => ({
      key: `r-${r.id}`,
      source: 'report' as const,
      title: r.title,
      score: r.score,
      total: r.total,
      at: r.created_at,
      answers: arr(r.answers),
    })),
    ...(subs.data ?? []).map((s) => {
      const t = (Array.isArray(s.hsk_assignments) ? s.hsk_assignments[0] : s.hsk_assignments) as { title: string } | null
      return { key: `a-${s.id}`, source: 'assignment' as const, title: t?.title ?? '배포 과제', score: s.score, total: s.total, at: s.submitted_at, answers: arr(s.answers) }
    }),
  ].sort((a, b) => (a.at < b.at ? 1 : -1))
  return NextResponse.json({ items })
}
