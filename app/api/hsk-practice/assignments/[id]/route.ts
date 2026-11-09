import { NextResponse } from 'next/server'
import { requireAuth, AuthError } from '@/lib/auth'
import { createServerClient } from '@/lib/supabase'

export const runtime = 'nodejs'

type Ctx = { params: Promise<{ id: string }> }

function authFail(err: unknown) {
  if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status })
  return NextResponse.json({ error: '인증 확인 실패' }, { status: 500 })
}

/** 세트 1개(+ 학생이면 내 제출). RLS 가 교수 본인/수강생만 보이게 한다. */
export async function GET(_req: Request, props: Ctx) {
  let auth
  try {
    auth = await requireAuth()
  } catch (err) {
    return authFail(err)
  }
  const { id } = await props.params
  const supabase = createServerClient()
  const { data: a } = await supabase
    .from('hsk_assignments')
    .select('id, class_id, title, modes, level, question_ids, due_date, created_at, classes(name)')
    .eq('id', id)
    .maybeSingle()
  if (!a) return NextResponse.json({ error: '세트를 찾을 수 없어요.' }, { status: 404 })
  const { data: sub } = await supabase
    .from('hsk_assignment_submissions')
    .select('answers, score, total, submitted_at')
    .eq('assignment_id', id)
    .eq('student_id', auth.userId)
    .maybeSingle()
  return NextResponse.json({ assignment: a, submission: sub ?? null })
}

/** 교수: 세트 삭제(제출도 함께 삭제) */
export async function DELETE(_req: Request, props: Ctx) {
  let auth
  try {
    auth = await requireAuth('professor')
  } catch (err) {
    return authFail(err)
  }
  const { id } = await props.params
  const supabase = createServerClient()
  const { error, count } = await supabase
    .from('hsk_assignments')
    .delete({ count: 'exact' })
    .eq('id', id)
    .eq('professor_id', auth.userId)
  if (error) return NextResponse.json({ error: '삭제하지 못했어요.' }, { status: 500 })
  if (!count) return NextResponse.json({ error: '세트를 찾을 수 없어요.' }, { status: 404 })
  return NextResponse.json({ ok: true })
}
