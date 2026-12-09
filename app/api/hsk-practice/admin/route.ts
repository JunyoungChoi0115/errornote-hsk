import { NextResponse } from 'next/server'
import { requireAuth, AuthError } from '@/lib/auth'
import { createAdminClient, createServerClient } from '@/lib/supabase'
import { normProgress, statsOf } from '@/lib/hsk-practice/progress'
import { isGuestEmail } from '@/lib/guest'
import { deleteGuests } from '@/lib/guest-cleanup'

export const runtime = 'nodejs'

/**
 * 운영자 전용: 전체 가입자 HSK 학습 현황 시트(원본 사이트의 "전체 가입자 관리").
 * hsk_admins 에 있는 사용자만 볼 수 있다. 이메일은 auth.users 에만 있어 서비스 권한으로 읽는다.
 */
async function load(): Promise<NextResponse> {
  let auth
  try {
    auth = await requireAuth()
  } catch (err) {
    if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status })
    return NextResponse.json({ error: '인증 확인 실패' }, { status: 500 })
  }

  const supabase = createServerClient()
  const { data: me } = await supabase.from('hsk_admins').select('user_id').eq('user_id', auth.userId).maybeSingle()
  if (!me) return NextResponse.json({ error: '운영자만 볼 수 있어요' }, { status: 403 })

  // 목록을 열 때 만료된 게스트를 먼저 정리한다
  await deleteGuests({ expiredOnly: true, max: 50 }).catch((e) => console.error('[api/hsk-practice/admin] guest cleanup', e))

  const admin = createAdminClient()
  const [{ data: profiles, error: pe }, { data: progress, error: ge }] = await Promise.all([
    admin.from('profiles').select('id, name, role, created_at').order('created_at', { ascending: true }),
    admin.from('hsk_progress').select('student_id, data, updated_at'),
  ])
  if (pe || ge) {
    console.error('[api/hsk-practice/admin]', pe || ge)
    return NextResponse.json({ error: `불러오지 못했어요 (가입자·학습 기록 조회: ${(pe || ge)?.message ?? '알 수 없음'})` }, { status: 500 })
  }

  // 이메일: auth.users (페이지 단위로 최대 5,000명)
  const emails = new Map<string, string>()
  for (let page = 1; page <= 5; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 })
    if (error || !data) break
    data.users.forEach((u) => u.email && emails.set(u.id, u.email))
    if (data.users.length < 1000) break
  }

  type ProgRow = { student_id: string; data: unknown; updated_at: string }
  const progMap = new Map<string, ProgRow>(((progress ?? []) as ProgRow[]).map((r) => [r.student_id, r] as [string, ProgRow]))
  const rows = (profiles ?? []).map((p) => {
    const pr = progMap.get(p.id)
    const prog = normProgress(pr?.data ?? null)
    return {
      id: p.id,
      email: emails.get(p.id) ?? '-',
      name: p.name || '-',
      role: p.role,
      created: p.created_at ? p.created_at.slice(0, 10) : '-',
      wordbook: null as number | null,
      lastSync: pr?.updated_at ? pr.updated_at.slice(0, 16).replace('T', ' ') : '-',
      st: statsOf(prog),
    }
  })

  // 단어장 개수(errornote vocabulary)
  const { data: vocabCounts } = await admin.from('vocabulary').select('student_id')
  const vc = new Map<string, number>()
  ;(vocabCounts ?? []).forEach((r) => vc.set(r.student_id, (vc.get(r.student_id) ?? 0) + 1))
  rows.forEach((r) => (r.wordbook = vc.get(r.id) ?? 0))

  // 개인 학습 반(가입 시 자동 생성, SELF-…) — 교수 화면에서는 숨기고 운영자만 본다
  const { data: selfCls } = await admin
    .from('classes')
    .select('id, professor_id, created_at, enrollments(student_id)')
    .like('invite_code', 'SELF-%')
    .order('created_at', { ascending: true })
  const { data: selfSessions } = await admin
    .from('sessions')
    .select('class_id, created_at')
    .in('class_id', (selfCls ?? []).map((c) => c.id))
  const sess = new Map<string, { n: number; last: string }>()
  ;(selfSessions ?? []).forEach((r) => {
    const k = r.class_id as string
    const cur = sess.get(k) ?? { n: 0, last: '' }
    cur.n++
    if (r.created_at > cur.last) cur.last = r.created_at
    sess.set(k, cur)
  })
  const nameOf = new Map<string, { name: string | null; role: string }>(
    (profiles ?? []).map((p) => [p.id, { name: p.name, role: p.role }] as const),
  )
  type EnrRow = { student_id: string }
  const selfClasses = (selfCls ?? []).map((c) => {
    const owner = nameOf.get(c.professor_id)
    const members = ((c.enrollments ?? []) as unknown as EnrRow[]).map((e) => e.student_id)
    const s = sess.get(c.id)
    return {
      id: c.id,
      ownerEmail: emails.get(c.professor_id) ?? '-',
      ownerName: owner?.name || '-',
      ownerRole: owner?.role ?? '-',
      created: c.created_at ? c.created_at.slice(0, 10) : '-',
      // 본인 외에 들어와 있는 계정(정상이라면 0)
      others: members.filter((m) => m !== c.professor_id).map((m) => emails.get(m) ?? m),
      sessions: s?.n ?? 0,
      lastSession: s?.last ? s.last.slice(0, 16).replace('T', ' ') : '-',
    }
  })

  return NextResponse.json({ rows, selfClasses })
}


/** 운영자 전용 — 어느 단계에서 실패했는지 화면에 보이도록 예외를 잡아 메시지로 돌려준다 */
export async function GET() {
  try {
    return await load()
  } catch (e) {
    console.error('[api/hsk-practice/admin GET]', e)
    return NextResponse.json({ error: `불러오지 못했어요 (서버 오류: ${e instanceof Error ? e.message : String(e)})` }, { status: 500 })
  }
}

/**
 * 운영자 전용: 가입자 역할 바꾸기(교수자 지정/해제). body: { userId, role: 'professor' | 'student' }
 * 바뀐 사람은 역할 캐시 쿠키 때문에 다시 로그인해야 화면이 바뀐다.
 */
export async function PATCH(req: Request) {
  let auth
  try {
    auth = await requireAuth()
  } catch (err) {
    if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status })
    return NextResponse.json({ error: '인증 확인 실패' }, { status: 500 })
  }
  const supabase = createServerClient()
  const { data: me } = await supabase.from('hsk_admins').select('user_id').eq('user_id', auth.userId).maybeSingle()
  if (!me) return NextResponse.json({ error: '운영자만 바꿀 수 있어요' }, { status: 403 })

  const body = (await req.json().catch(() => ({}))) as { userId?: unknown; role?: unknown }
  const userId = typeof body.userId === 'string' ? body.userId : ''
  const role = body.role === 'professor' || body.role === 'student' ? body.role : null
  if (!userId || !role) return NextResponse.json({ error: '잘못된 요청이에요' }, { status: 400 })

  const admin = createAdminClient()
  const { data, error } = await admin.from('profiles').update({ role }).eq('id', userId).select('id, role').maybeSingle()
  if (error) {
    console.error('[api/hsk-practice/admin PATCH]', error)
    return NextResponse.json({ error: '바꾸지 못했어요' }, { status: 500 })
  }
  if (!data) return NextResponse.json({ error: '가입자를 찾을 수 없어요' }, { status: 404 })
  return NextResponse.json({ ok: true, role: data.role })
}

/**
 * 운영자 전용: 게스트 계정 삭제. body: { userId } 한 명, { all: true } 전체.
 * 게스트 이메일이 아닌 계정은 어떤 경우에도 지우지 않는다.
 */
export async function DELETE(req: Request) {
  let auth
  try {
    auth = await requireAuth()
  } catch (err) {
    if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status })
    return NextResponse.json({ error: '인증 확인 실패' }, { status: 500 })
  }
  const supabase = createServerClient()
  const { data: me } = await supabase.from('hsk_admins').select('user_id').eq('user_id', auth.userId).maybeSingle()
  if (!me) return NextResponse.json({ error: '운영자만 지울 수 있어요' }, { status: 403 })

  const body = (await req.json().catch(() => ({}))) as { userId?: unknown; all?: unknown }
  try {
    if (body.all === true) {
      const r = await deleteGuests({ expiredOnly: false })
      return NextResponse.json({ ok: true, deleted: r.deleted, failed: r.failed })
    }
    const userId = typeof body.userId === 'string' ? body.userId : ''
    if (!userId) return NextResponse.json({ error: '잘못된 요청이에요' }, { status: 400 })
    const admin = createAdminClient()
    const { data, error } = await admin.auth.admin.getUserById(userId)
    if (error || !data.user) return NextResponse.json({ error: '계정을 찾을 수 없어요' }, { status: 404 })
    if (!isGuestEmail(data.user.email)) return NextResponse.json({ error: '게스트 계정만 지울 수 있어요' }, { status: 403 })
    const { error: delError } = await admin.auth.admin.deleteUser(userId)
    if (delError) throw delError
    return NextResponse.json({ ok: true, deleted: [userId], failed: 0 })
  } catch (e) {
    console.error('[api/hsk-practice/admin DELETE]', e)
    return NextResponse.json({ error: '지우지 못했어요' }, { status: 500 })
  }
}
