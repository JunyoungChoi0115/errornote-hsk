import { NextResponse } from 'next/server'
import { requireAuth, AuthError } from '@/lib/auth'
import { createAdminClient, createServerClient } from '@/lib/supabase'
import { normProgress, statsOf } from '@/lib/hsk-practice/progress'

export const runtime = 'nodejs'

/**
 * 운영자 전용: 전체 가입자 HSK 학습 현황 시트(원본 사이트의 "전체 가입자 관리").
 * hsk_admins 에 있는 사용자만 볼 수 있다. 이메일은 auth.users 에만 있어 서비스 권한으로 읽는다.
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
  const { data: me } = await supabase.from('hsk_admins').select('user_id').eq('user_id', auth.userId).maybeSingle()
  if (!me) return NextResponse.json({ error: '운영자만 볼 수 있어요' }, { status: 403 })

  const admin = createAdminClient()
  const [{ data: profiles, error: pe }, { data: progress, error: ge }] = await Promise.all([
    admin.from('profiles').select('id, name, role, created_at').order('created_at', { ascending: true }),
    admin.from('hsk_progress').select('student_id, data, updated_at'),
  ])
  if (pe || ge) {
    console.error('[api/hsk-practice/admin]', pe || ge)
    return NextResponse.json({ error: '불러오지 못했어요' }, { status: 500 })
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

  return NextResponse.json({ rows })
}
