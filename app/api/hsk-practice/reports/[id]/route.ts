import { NextResponse } from 'next/server'
import { requireAuth, AuthError } from '@/lib/auth'
import { createAdminClient, createServerClient } from '@/lib/supabase'
import { fillStudentNames } from '@/lib/hsk-practice/report-names'

export const runtime = 'nodejs'

type Ctx = { params: Promise<{ id: string }> }

function authFail(err: unknown) {
  if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status })
  return NextResponse.json({ error: '인증 확인 실패' }, { status: 500 })
}

/** 보낸 풀이 1건(고른 보기 포함). RLS: 보낸 학생 본인 또는 받은 교수(반 교수·직접 받은 교수)만. */
export async function GET(_req: Request, props: Ctx) {
  let auth
  try {
    auth = await requireAuth()
  } catch (err) {
    return authFail(err)
  }
  const { id } = await props.params
  const supabase = createServerClient()
  const { data } = await supabase
    .from('hsk_practice_reports')
    .select('id, class_id, title, answers, score, total, created_at, viewed_at, student_id, profiles(name, student_id), classes(name)')
    .eq('id', id)
    .maybeSingle()
  if (!data) return NextResponse.json({ error: '찾을 수 없어요.' }, { status: 404 })
  // 교수가 처음 열면 '확인함' 표시(RLS 로 받은 교수임이 이미 확인됨)
  if (auth.role === 'professor' && !data.viewed_at) {
    await createAdminClient().from('hsk_practice_reports').update({ viewed_at: new Date().toISOString() }).eq('id', id)
  }
  const [report] = await fillStudentNames([data])
  return NextResponse.json({ report })
}

/** 교수: 받은 풀이 삭제 */
export async function DELETE(_req: Request, props: Ctx) {
  try {
    await requireAuth('professor')
  } catch (err) {
    return authFail(err)
  }
  const { id } = await props.params
  const supabase = createServerClient()
  const { error, count } = await supabase.from('hsk_practice_reports').delete({ count: 'exact' }).eq('id', id)
  if (error) return NextResponse.json({ error: '삭제하지 못했어요.' }, { status: 500 })
  if (!count) return NextResponse.json({ error: '찾을 수 없어요.' }, { status: 404 })
  return NextResponse.json({ ok: true })
}
