import { NextResponse } from 'next/server'
import { requireAuth, AuthError } from '@/lib/auth'
import { createAdminClient, createServerClient } from '@/lib/supabase'
import { addXp, updateStreak, XP_FOR_CORRECT_QUIZ } from '@/lib/gamification'
import { gradingBank } from '@/lib/hsk-practice/overrides-server'
import { gradeAnswers } from '@/lib/hsk-practice/assignment'
import type { Json } from '@/types/database'

export const runtime = 'nodejs'

type Ctx = { params: Promise<{ id: string }> }

/**
 * 학생 제출·채점. body: { answers: { [questionId]: 고른 보기 텍스트 } }
 * - 세트가 보이는지(=수강 중인지)를 RLS 로 확인한 뒤, 서버가 채점해 service_role 로 저장한다
 *   (학생이 점수를 직접 쓸 수 없게 제출 테이블엔 학생 쓰기 정책이 없다).
 * - 한 번만 제출할 수 있다.
 */
export async function POST(req: Request, props: Ctx) {
  let auth
  try {
    auth = await requireAuth()
  } catch (err) {
    if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status })
    return NextResponse.json({ error: '인증 확인 실패' }, { status: 500 })
  }
  const { id } = await props.params
  let body: { answers?: unknown }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: '잘못된 JSON' }, { status: 400 })
  }
  const answers = body.answers && typeof body.answers === 'object' ? (body.answers as Record<string, unknown>) : {}

  const supabase = createServerClient()
  const { data: a } = await supabase.from('hsk_assignments').select('id, question_ids').eq('id', id).maybeSingle()
  if (!a) return NextResponse.json({ error: '세트를 찾을 수 없어요.' }, { status: 404 })

  const admin = createAdminClient()
  const { data: existing } = await admin
    .from('hsk_assignment_submissions')
    .select('id')
    .eq('assignment_id', id)
    .eq('student_id', auth.userId)
    .maybeSingle()
  if (existing) return NextResponse.json({ error: '이미 제출했어요.' }, { status: 409 })

  const { graded, score, total } = gradeAnswers(await gradingBank(), a.question_ids, answers)
  const { error } = await admin.from('hsk_assignment_submissions').insert({
    assignment_id: id,
    student_id: auth.userId,
    answers: graded as unknown as Json,
    score,
    total,
  })
  if (error) {
    console.error('[api/hsk-practice/assignments submit]', error)
    return NextResponse.json({ error: '제출하지 못했어요.' }, { status: 500 })
  }

  // 연속 학습일·XP(실패해도 제출은 성공)
  try {
    await updateStreak(auth.userId)
    if (score > 0) await addXp(auth.userId, score * XP_FOR_CORRECT_QUIZ)
  } catch (err) {
    console.warn('[api/hsk-practice/assignments submit] 게이미피케이션 반영 실패(비치명):', err)
  }

  return NextResponse.json({ score, total, answers: graded })
}
