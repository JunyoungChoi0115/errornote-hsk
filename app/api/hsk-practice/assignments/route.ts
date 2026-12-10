import { NextResponse } from 'next/server'
import { requireAuth, AuthError } from '@/lib/auth'
import { createServerClient } from '@/lib/supabase'
import { SERVER_BANK } from '@/lib/hsk-practice/bank-server'
import { getFeatureAccess, getVisibilityMap } from '@/lib/feature-access'
import { ASSIGNABLE_MODES, modesOf, pickQuestionIds, validateIds, type AssignLevel } from '@/lib/hsk-practice/assignment'
import type { QuizMode } from '@/lib/hsk-practice/types'

export const runtime = 'nodejs'

function authFail(err: unknown) {
  if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status })
  return NextResponse.json({ error: '인증 확인 실패' }, { status: 500 })
}

/**
 * 교수: 내가 낸 HSK 문제 세트(반 이름·제출 수·수강생 수 포함)
 * 학생: 수강 중인 반에 나온 세트 + 내 제출 결과
 */
export async function GET() {
  let auth
  try {
    auth = await requireAuth()
  } catch (err) {
    return authFail(err)
  }
  const supabase = createServerClient()

  if (auth.role === 'professor') {
    const { data, error } = await supabase
      .from('hsk_assignments')
      .select('id, class_id, title, modes, level, question_ids, due_date, created_at, classes(name, semester, enrollments(count)), hsk_assignment_submissions(count)')
      .eq('professor_id', auth.userId)
      .order('created_at', { ascending: false })
    if (error) {
      console.error('[api/hsk-practice/assignments GET professor]', error)
      return NextResponse.json({ error: '목록을 불러오지 못했어요' }, { status: 500 })
    }
    return NextResponse.json({ role: 'professor', items: data ?? [] })
  }

  const [{ data: sets, error }, { data: subs }] = await Promise.all([
    supabase
      .from('hsk_assignments')
      .select('id, class_id, title, modes, level, question_ids, due_date, created_at, classes(name)')
      .order('created_at', { ascending: false })
      .limit(50),
    supabase.from('hsk_assignment_submissions').select('assignment_id, score, total, submitted_at').eq('student_id', auth.userId),
  ])
  if (error) {
    console.error('[api/hsk-practice/assignments GET student]', error)
    return NextResponse.json({ error: '목록을 불러오지 못했어요' }, { status: 500 })
  }
  const subMap = new Map((subs ?? []).map((s) => [s.assignment_id, s] as const))
  return NextResponse.json({
    role: 'student',
    items: (sets ?? []).map((a) => ({ ...a, submission: subMap.get(a.id) ?? null })),
  })
}

/**
 * 교수: 반에 HSK 문제 세트 배포.
 * body: { classId, title, level, dueDate?, 그리고 (무작위) modes[] + count  또는 (직접 고르기) questionIds[] }
 */
export async function POST(req: Request) {
  let auth
  try {
    auth = await requireAuth('professor')
  } catch (err) {
    return authFail(err)
  }
  let body: { classId?: unknown; title?: unknown; modes?: unknown; level?: unknown; count?: unknown; dueDate?: unknown; questionIds?: unknown }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: '잘못된 JSON' }, { status: 400 })
  }

  const classId = typeof body.classId === 'string' ? body.classId : ''
  const title = typeof body.title === 'string' ? body.title.trim().slice(0, 100) : ''
  const modes = (Array.isArray(body.modes) ? body.modes : []).filter((m): m is QuizMode =>
    ASSIGNABLE_MODES.includes(m as QuizMode),
  )
  const level: AssignLevel = ['all', '4', '5', '6'].includes(String(body.level)) ? (String(body.level) as AssignLevel) : 'all'
  const count = Math.min(Math.max(Number(body.count) || 10, 1), 50)
  const due = typeof body.dueDate === 'string' && body.dueDate ? new Date(body.dueDate) : null

  if (!classId) return NextResponse.json({ error: '반을 골라 주세요.' }, { status: 400 })
  if (!title) return NextResponse.json({ error: '제목을 입력해 주세요.' }, { status: 400 })
  // HSK 3.0 시범 문항은 운영자 메뉴에서 공개했거나 운영자 보기를 켠 경우에만 배포할 수 있다
  const [vis, fa] = await Promise.all([getVisibilityMap(), getFeatureAccess()])
  const allow30 = vis.hsk30 === 'on' || fa.unlocked
  const picked = Array.isArray(body.questionIds) ? validateIds(SERVER_BANK, body.questionIds, 50, allow30) : null
  if (picked !== null && !picked.length) return NextResponse.json({ error: '문항을 하나 이상 골라 주세요.' }, { status: 400 })
  if (picked === null && !modes.length) return NextResponse.json({ error: '유형을 하나 이상 골라 주세요.' }, { status: 400 })
  if (due && Number.isNaN(due.getTime())) return NextResponse.json({ error: '마감일 형식이 올바르지 않아요.' }, { status: 400 })

  const supabase = createServerClient()
  const { data: cls } = await supabase
    .from('classes')
    .select('id')
    .eq('id', classId)
    .eq('professor_id', auth.userId)
    .maybeSingle()
  if (!cls) return NextResponse.json({ error: '내 반이 아니에요.' }, { status: 403 })

  const questionIds = picked ?? pickQuestionIds(SERVER_BANK, modes, level, count, allow30)
  const setModes = picked ? modesOf(SERVER_BANK, picked) : modes
  if (!questionIds.length) return NextResponse.json({ error: '고른 조건에 맞는 문항이 없어요.' }, { status: 400 })

  const { data, error } = await supabase
    .from('hsk_assignments')
    .insert({
      class_id: classId,
      professor_id: auth.userId,
      title,
      modes: setModes,
      level,
      question_ids: questionIds,
      due_date: due ? due.toISOString() : null,
    })
    .select('id')
    .single()
  if (error || !data) {
    console.error('[api/hsk-practice/assignments POST]', error)
    return NextResponse.json({ error: '배포하지 못했어요.' }, { status: 500 })
  }
  return NextResponse.json({ id: data.id, count: questionIds.length }, { status: 201 })
}
