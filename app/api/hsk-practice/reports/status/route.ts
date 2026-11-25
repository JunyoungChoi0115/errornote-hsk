import { NextResponse } from 'next/server'
import { requireAuth, AuthError } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase'
import { SERVER_BANK } from '@/lib/hsk-practice/bank-server'
import { indexBank } from '@/lib/hsk-practice/assignment'
import { MODE_GROUPS, featuredUntil } from '@/lib/hsk-practice/constants'
import { CLASS_ROSTER, rosterNameOf } from '@/lib/hsk-practice/roster'
import type { Json } from '@/types/database'

export const runtime = 'nodejs'

const BANK_INDEX = indexBank(SERVER_BANK)

/**
 * 교수: 수업 과제별 제출 현황 표 — 명단(CLASS_ROSTER)에 있는 이름만, 나에게(내 반으로 또는 바로) 보낸 풀이 기준.
 * 과제를 올린 날 이후에 보낸 풀이 중 그 과제 유형 문제가 들어 있으면 '제출'.
 */
export async function GET() {
  let auth
  try {
    auth = await requireAuth()
  } catch (err) {
    if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status })
    return NextResponse.json({ error: '인증 확인 실패' }, { status: 500 })
  }
  if (auth.role !== 'professor') return NextResponse.json({ error: '교수님만 볼 수 있어요.' }, { status: 403 })

  const admin = createAdminClient()
  const tasks = MODE_GROUPS.filter((g) => g.tag === '수업 과제' && g.addedAt)
    .sort((a, b) => (a.addedAt! < b.addedAt! ? 1 : -1))
    .map((g) => ({ label: g.label, addedAt: g.addedAt!, due: featuredUntil(g)?.toISOString() ?? null, modes: g.modes.map((m) => m.mode as string) }))

  const [{ data: people }, { data: myClasses }] = await Promise.all([
    admin.from('profiles').select('id, name, role').or(CLASS_ROSTER.map((n) => `name.ilike.%${n}%`).join(',')),
    admin.from('classes').select('id').eq('professor_id', auth.userId),
  ])
  // 프로필 이름을 명단 이름으로 맞춘다(학과·학번이 붙어 있어도)
  const ppl = ((people ?? []) as { id: string; name: string | null; role: string }[])
    .map((p) => ({ ...p, name: rosterNameOf(p.name) }))
    .filter((p) => p.name)
  const students = ppl.filter((p) => p.role === 'student')
  const classIds = ((myClasses ?? []) as { id: string }[]).map((c) => c.id)

  type R = { student_id: string; created_at: string; score: number; total: number; answers: Json; class_id: string | null; professor_id: string | null }
  let reports: R[] = []
  if (students.length) {
    const { data } = await admin
      .from('hsk_practice_reports')
      .select('student_id, created_at, score, total, answers, class_id, professor_id')
      .in('student_id', students.map((s) => s.id))
      .order('created_at', { ascending: true })
      .limit(2000)
    reports = ((data ?? []) as R[]).filter((r) => r.professor_id === auth.userId || (r.class_id && classIds.includes(r.class_id)))
  }
  const modesOf = (answers: Json) => {
    const s = new Set<string>()
    if (Array.isArray(answers)) for (const a of answers as Array<{ id?: string }>) { const m = a?.id ? BANK_INDEX.get(a.id)?.mode : undefined; if (m) s.add(m) }
    return s
  }
  const withModes = reports.map((r) => ({ ...r, modes: modesOf(r.answers) }))

  const rows = CLASS_ROSTER.map((name) => {
    const accs = students.filter((s) => (s.name ?? '').trim() === name)
    const isProfessor = !accs.length && ppl.some((p) => (p.name ?? '').trim() === name && p.role === 'professor')
    const ids = new Set(accs.map((a) => a.id))
    const cells = tasks.map((t) => {
      const from = new Date(`${t.addedAt}T00:00:00+09:00`).getTime()
      const hits = withModes.filter((r) => ids.has(r.student_id) && new Date(r.created_at).getTime() >= from && t.modes.some((m) => r.modes.has(m)))
      if (!hits.length) return null
      const last = hits[hits.length - 1]
      return { at: hits[0].created_at, score: last.score, total: last.total, count: hits.length, late: !!t.due && new Date(hits[0].created_at) > new Date(t.due) }
    })
    return { name, hasAccount: accs.length > 0, isProfessor, cells }
  })
  return NextResponse.json({ tasks: tasks.map(({ modes: _m, ...t }) => t), rows })
}
