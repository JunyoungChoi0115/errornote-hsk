import { NextResponse } from 'next/server'
import { requireAuth, AuthError } from '@/lib/auth'
import { createServerClient } from '@/lib/supabase'

export const runtime = 'nodejs'

type Ctx = { params: Promise<{ id: string }> }

/**
 * 교수: 내가 개설한 반 삭제.
 * 수강 등록·과제·HSK 과제·반 안의 제출 기록은 DB 의 ON DELETE CASCADE 로 함께 지워진다(학생 계정은 남음).
 * 가입 때 자동 생성된 개인 학습 반(SELF-…)은 지울 수 없다.
 * 확인 코드 입력은 화면(실수 방지)에서 하고, 서버는 body.confirm === true 만 요구한다.
 */
export async function DELETE(req: Request, props: Ctx) {
  let auth
  try {
    auth = await requireAuth('professor')
  } catch (err) {
    if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status })
    return NextResponse.json({ error: '인증 확인 실패' }, { status: 500 })
  }
  const { id } = await props.params
  const body = (await req.json().catch(() => ({}))) as { confirm?: unknown }
  if (body.confirm !== true) return NextResponse.json({ error: '삭제 확인이 필요해요.' }, { status: 400 })

  const supabase = createServerClient()
  const { data: cls } = await supabase
    .from('classes')
    .select('id, invite_code')
    .eq('id', id)
    .eq('professor_id', auth.userId)
    .maybeSingle()
  if (!cls) return NextResponse.json({ error: '반을 찾을 수 없어요.' }, { status: 404 })
  if (cls.invite_code.startsWith('SELF-')) {
    return NextResponse.json({ error: '개인 학습 반은 삭제할 수 없어요.' }, { status: 400 })
  }

  const { error } = await supabase.from('classes').delete().eq('id', id).eq('professor_id', auth.userId)
  if (error) {
    console.error('[api/professor/classes DELETE]', error)
    return NextResponse.json({ error: '삭제하지 못했어요.' }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
