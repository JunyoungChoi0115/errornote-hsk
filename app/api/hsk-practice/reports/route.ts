import { NextResponse } from 'next/server'
import { requireAuth, AuthError } from '@/lib/auth'
import { createAdminClient, createServerClient } from '@/lib/supabase'
import { SERVER_BANK } from '@/lib/hsk-practice/bank-server'
import { gradingBank } from '@/lib/hsk-practice/overrides-server'
import { gradeAnswers, indexBank } from '@/lib/hsk-practice/assignment'
import type { Json } from '@/types/database'
import { createInAppNotification } from '@/lib/in-app-notifications'
import { notifyAdminTelegram } from '@/lib/telegram'
import { fillStudentNames } from '@/lib/hsk-practice/report-names'

export const runtime = 'nodejs'

// 학생에게 '받을 교수님'으로 보이지 않게 할 교수자 계정(운영자 본인의 시험용 교수 계정)
const HIDDEN_PROFESSOR_IDS = new Set(['8b8d6c58-9fe7-4b5b-b739-a0bb366a5396'])
// 위 계정까지 모두 보이는 계정(운영자 본인의 학생·교수 계정)
const SEE_ALL_PROFESSORS = new Set(['4bff5b52-74db-49f3-b8f1-4431caf29129', '8b8d6c58-9fe7-4b5b-b739-a0bb366a5396'])

const BANK_INDEX = indexBank(SERVER_BANK)

function authFail(err: unknown) {
  if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status })
  return NextResponse.json({ error: '인증 확인 실패' }, { status: 500 })
}

/**
 * 학생: 보낼 수 있는 반 목록 + 교수자로 등록된 교수님 목록 + 내가 보낸 풀이 목록
 * 교수: 내 반으로 왔거나 나에게 바로 온 풀이 목록(?classId= 로 한 반만, ?classId=direct 는 바로 온 것만)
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
    if (classId === 'direct') q = q.is('class_id', null)
    else if (classId) q = q.eq('class_id', classId)
    const { data, error } = await q
    if (error) {
      console.error('[api/hsk-practice/reports GET professor]', error)
      return NextResponse.json({ error: '목록을 불러오지 못했어요' }, { status: 500 })
    }
    return NextResponse.json({ role: 'professor', items: await fillStudentNames(data ?? []) })
  }

  const [{ data: enr }, { data: mine }] = await Promise.all([
    supabase.from('enrollments').select('class_id, classes(id, name, invite_code, professor_id)').eq('student_id', auth.userId),
    supabase
      .from('hsk_practice_reports')
      .select('id, class_id, title, score, total, created_at, answers, classes(name)')
      .eq('student_id', auth.userId)
      .order('created_at', { ascending: false })
      .limit(50),
  ])
  type C = { id: string; name: string; invite_code: string; professor_id: string } | null
  const cls = (enr ?? [])
    .map((e) => (Array.isArray(e.classes) ? e.classes[0] : e.classes) as C)
    .filter((c): c is NonNullable<C> => !!c && !c.invite_code.startsWith('SELF-'))
    .filter((c) => SEE_ALL_PROFESSORS.has(auth.userId) || !HIDDEN_PROFESSOR_IDS.has(c.professor_id))
  // 받을 교수님 — 학생은 교수 프로필을 직접 못 읽으니 서버 권한으로 교수자 이름만
  const { data: profs } = await createAdminClient().from('profiles').select('id, name').eq('role', 'professor')
  const profList = ((profs ?? []) as { id: string; name: string | null }[]).filter(
    (p) => p.id !== auth.userId && (SEE_ALL_PROFESSORS.has(auth.userId) || !HIDDEN_PROFESSOR_IDS.has(p.id)),
  )
  const profName = new Map(profList.map((p) => [p.id, p.name]))
  const classes = cls.map((c) => ({ id: c.id, name: c.name, professor: profName.get(c.professor_id) || '교수님' }))
  // 수업 반 교수님이 아닌 다른 교수자 — 반을 거치지 않고 바로 보낸다
  const mineProf = new Set(cls.map((c) => c.professor_id))
  const professors = profList
    .filter((p) => !mineProf.has(p.id) && (p.name ?? '').trim())
    .map((p) => ({ id: p.id, name: (p.name as string).trim() }))
    .sort((a, b) => a.name.localeCompare(b.name, 'ko'))
  // 보낸 풀이마다 어떤 유형 문제였는지(과제 제출 여부 표시용) — 답안 자체는 돌려주지 않는다
  const items = ((mine ?? []) as Array<Record<string, unknown> & { answers?: Json }>).map(({ answers, ...rest }) => {
    const modes = new Set<string>()
    if (Array.isArray(answers)) for (const a of answers as Array<{ id?: string }>) { const m = a?.id ? BANK_INDEX.get(a.id)?.mode : undefined; if (m) modes.add(m) }
    return { ...rest, modes: [...modes] }
  })
  return NextResponse.json({ role: 'student', classes, professors, items })
}

/**
 * 학생: 문제 탭에서 푼 결과를 교수님께 보내기.
 * body: { classId | professorId, title, answers: [{ id, chosen }] } — classId 는 내 수업 반, professorId 는 교수자 누구나
 */
export async function POST(req: Request) {
  let auth
  try {
    auth = await requireAuth()
  } catch (err) {
    return authFail(err)
  }
  let body: { classId?: unknown; professorId?: unknown; title?: unknown; answers?: unknown }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: '잘못된 JSON' }, { status: 400 })
  }
  const classId = typeof body.classId === 'string' ? body.classId : ''
  const professorId = typeof body.professorId === 'string' ? body.professorId : ''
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
  if (!classId && !professorId) return NextResponse.json({ error: '받을 교수님을 골라 주세요.' }, { status: 400 })
  if (!ids.length) return NextResponse.json({ error: '보낼 수 있는 문항이 없어요.' }, { status: 400 })

  const supabase = createServerClient()
  const admin = createAdminClient()
  // 받는 교수님과(반으로 보낼 때) 반 이름 확인
  let toProf = ''
  let className: string | null = null
  if (classId) {
    const { data: enr } = await supabase
      .from('enrollments')
      .select('class_id, classes(invite_code, name, professor_id)')
      .eq('student_id', auth.userId)
      .eq('class_id', classId)
      .maybeSingle()
    const cls = enr
      ? ((Array.isArray(enr.classes) ? enr.classes[0] : enr.classes) as { invite_code: string; name: string; professor_id: string } | null)
      : null
    if (!cls || cls.invite_code.startsWith('SELF-')) {
      return NextResponse.json({ error: '등록된 반이 아니에요.' }, { status: 403 })
    }
    toProf = cls.professor_id
    className = cls.name
  } else {
    const { data: p } = await admin.from('profiles').select('id, role').eq('id', professorId).maybeSingle()
    if (!p || p.role !== 'professor' || p.id === auth.userId) {
      return NextResponse.json({ error: '교수자로 등록된 분께만 보낼 수 있어요.' }, { status: 403 })
    }
    toProf = p.id
  }

  const { graded, score, total } = gradeAnswers(await gradingBank(), ids, answers)
  const row = { student_id: auth.userId, class_id: classId || null, professor_id: toProf, title, answers: graded as unknown as Json, score, total }
  let { data, error } = await admin.from('hsk_practice_reports').insert(row).select('id').single()
  // professor_id 열이 아직 없는 DB(마이그레이션 전) — 반으로 보내는 건 예전 방식으로
  if (error && /professor_id/.test(error.message ?? '') && classId) {
    const { professor_id: _drop, ...old } = row
    void _drop
    ;({ data, error } = await admin.from('hsk_practice_reports').insert({ ...old, class_id: classId }).select('id').single())
  }
  if (error || !data) {
    console.error('[api/hsk-practice/reports POST]', error)
    return NextResponse.json(
      { error: !classId && /professor_id|class_id/.test(error?.message ?? '') ? '다른 교수님께 바로 보내기는 곧 열려요. 지금은 수업 반 교수님께 보내 주세요.' : '보내지 못했어요.' },
      { status: 500 },
    )
  }
  // 교수님께 알림 — 알림함·대시보드에서 바로 결과지로
  try {
    const { data: me } = await admin.from('profiles').select('name').eq('id', auth.userId).maybeSingle()
    const { data: prof } = await admin.from('profiles').select('name').eq('id', toProf).maybeSingle()
    await notifyAdminTelegram(
      `📄 풀이 제출 — ${(me as { name?: string | null } | null)?.name || '학생'} → ${(prof as { name?: string | null } | null)?.name || '교수'} 교수님\n${className ?? '직접 보낸 풀이'} · ${title} · ${score}/${total}`,
    )
    await createInAppNotification(admin, {
      userId: toProf,
      type: 'hsk_report',
      title: `📄 ${(me as { name?: string | null } | null)?.name || '학생'}의 풀이가 도착했어요`,
      body: `${className ?? '직접 보낸 풀이'} · ${title} · ${score}/${total}`,
      linkUrl: `/hsk-assign?tab=reports&report=${data.id}`,
      payload: { reportId: data.id, classId: classId || null },
    })
  } catch (e) {
    console.error('[api/hsk-practice/reports POST notify]', e)
  }
  return NextResponse.json({ id: data.id, score, total }, { status: 201 })
}
