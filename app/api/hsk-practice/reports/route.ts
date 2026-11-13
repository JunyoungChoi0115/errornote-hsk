import { NextResponse } from 'next/server'
import { requireAuth, AuthError } from '@/lib/auth'
import { createAdminClient, createServerClient } from '@/lib/supabase'
import { SERVER_BANK } from '@/lib/hsk-practice/bank-server'
import { gradeAnswers, indexBank } from '@/lib/hsk-practice/assignment'
import type { Json } from '@/types/database'
import { createInAppNotification } from '@/lib/in-app-notifications'

export const runtime = 'nodejs'

function authFail(err: unknown) {
  if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status })
  return NextResponse.json({ error: '인증 확인 실패' }, { status: 500 })
}

/**
 * 학생: 보낼 수 있는 반 목록 + 내가 보낸 풀이 목록
 * 교수: 내 반으로 온 풀이 목록(?classId= 로 한 반만)
 */
export async function GET(req: Request) {
  let auth
  try {
    auth = await requireAuth()
  } catch (err) {
    return authFail(err)
  }
  const supabase = createServerClient()
  const classId = new URL(req.url).searchParams.get('classId')

  if (auth.role === 'professor') {
    let q = supabase
      .from('hsk_practice_reports')
      .select('id, class_id, title, score, total, created_at, viewed_at, student_id, profiles(name, student_id), classes(name)')
      .order('created_at', { ascending: false })
      .limit(200)
    if (classId) q = q.eq('class_id', classId)
    const { data, error } = await q
    if (error) {
      console.error('[api/hsk-practice/reports GET professor]', error)
      return NextResponse.json({ error: '목록을 불러오지 못했어요' }, { status: 500 })
    }
    return NextResponse.json({ role: 'professor', items: data ?? [] })
  }

  const [{ data: enr }, { data: mine }] = await Promise.all([
    supabase.from('enrollments').select('class_id, classes(id, name, invite_code, professor_id)').eq('student_id', auth.userId),
    supabase
      .from('hsk_practice_reports')
      .select('id, class_id, title, score, total, created_at, classes(name)')
      .eq('student_id', auth.userId)
      .order('created_at', { ascending: false })
      .limit(50),
  ])
  type C = { id: string; name: string; invite_code: string; professor_id: string } | null
  const cls = (enr ?? [])
    .map((e) => (Array.isArray(e.classes) ? e.classes[0] : e.classes) as C)
    .filter((c): c is NonNullable<C> => !!c && !c.invite_code.startsWith('SELF-'))
  // 받을 교수님 이름 — 학생은 교수 프로필을 직접 못 읽으니 서버 권한으로 이름만
  const profIds = [...new Set(cls.map((c) => c.professor_id))]
  const { data: profs } = profIds.length
    ? await createAdminClient().from('profiles').select('id, name').in('id', profIds)
    : { data: [] }
  const profName = new Map(((profs ?? []) as { id: string; name: string | null }[]).map((p) => [p.id, p.name]))
  const classes = cls.map((c) => ({ id: c.id, name: c.name, professor: profName.get(c.professor_id) || '교수님' }))
  return NextResponse.json({ role: 'student', classes, items: mine ?? [] })
}

/** 학생: 문제 탭에서 푼 결과를 반(교수)에 보내기. body: { classId, title, answers: [{ id, chosen }] } */
export async function POST(req: Request) {
  let auth
  try {
    auth = await requireAuth()
  } catch (err) {
    return authFail(err)
  }
  let body: { classId?: unknown; title?: unknown; answers?: unknown }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: '잘못된 JSON' }, { status: 400 })
  }
  const classId = typeof body.classId === 'string' ? body.classId : ''
  const title = (typeof body.title === 'string' ? body.title.trim() : '').slice(0, 100) || 'HSK 문제 풀이'
  const raw = Array.isArray(body.answers) ? body.answers.slice(0, 100) : []

  // 문항 은행에 있는 문항만(단어장 퀴즈 등은 제외), 중복 제거
  const idx = indexBank(SERVER_BANK)
  const ids: string[] = []
  const answers: Record<string, unknown> = {}
  raw.forEach((a) => {
    const r = a as { id?: unknown; chosen?: unknown }
    if (typeof r.id !== 'string' || !idx.has(r.id) || r.id in answers) return
    ids.push(r.id)
    answers[r.id] = r.chosen
  })
  if (!classId) return NextResponse.json({ error: '보낼 반을 골라 주세요.' }, { status: 400 })
  if (!ids.length) return NextResponse.json({ error: '보낼 수 있는 문항이 없어요.' }, { status: 400 })

  const supabase = createServerClient()
  const { data: enr } = await supabase
    .from('enrollments')
    .select('class_id, classes(invite_code)')
    .eq('student_id', auth.userId)
    .eq('class_id', classId)
    .maybeSingle()
  const cls = enr ? ((Array.isArray(enr.classes) ? enr.classes[0] : enr.classes) as { invite_code: string } | null) : null
  if (!cls || cls.invite_code.startsWith('SELF-')) {
    return NextResponse.json({ error: '등록된 반이 아니에요.' }, { status: 403 })
  }

  const { graded, score, total } = gradeAnswers(SERVER_BANK, ids, answers)
  const admin = createAdminClient()
  const { data, error } = await admin
    .from('hsk_practice_reports')
    .insert({ student_id: auth.userId, class_id: classId, title, answers: graded as unknown as Json, score, total })
    .select('id')
    .single()
  if (error || !data) {
    console.error('[api/hsk-practice/reports POST]', error)
    return NextResponse.json({ error: '보내지 못했어요.' }, { status: 500 })
  }
  // 교수님께 알림 — 알림함·대시보드에서 바로 결과지로
  try {
    const { data: c } = await admin.from('classes').select('professor_id, name').eq('id', classId).maybeSingle()
    const { data: me } = await admin.from('profiles').select('name').eq('id', auth.userId).maybeSingle()
    if (c?.professor_id) {
      await createInAppNotification(admin, {
        userId: c.professor_id,
        type: 'hsk_report',
        title: `📄 ${(me as { name?: string | null } | null)?.name || '학생'}의 풀이가 도착했어요`,
        body: `${c.name} · ${title} · ${score}/${total}`,
        linkUrl: `/hsk-assign?tab=reports&report=${data.id}`,
        payload: { reportId: data.id, classId },
      })
    }
  } catch (e) {
    console.error('[api/hsk-practice/reports POST notify]', e)
  }
  return NextResponse.json({ id: data.id, score, total }, { status: 201 })
}
