import { NextResponse } from 'next/server'
import { requireAuth, AuthError } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase'

export const runtime = 'nodejs'

/**
 * 홈 '거리 산책' — 다른 학생들의 아바타 모습만(이름·아이디 없이) 몇 명 무작위로.
 * 최근에 꾸민 사람 위주로 최대 6명.
 */
export async function GET() {
  let auth
  try {
    auth = await requireAuth()
  } catch (err) {
    if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status })
    return NextResponse.json({ error: '인증 확인 실패' }, { status: 500 })
  }
  const { data } = await createAdminClient()
    .from('avatar_looks')
    .select('student_id, hat, outfit, acc, gender, hair, hair_color, top, updated_at')
    .neq('student_id', auth.userId)
    .order('updated_at', { ascending: false })
    .limit(30)
  const rows = (data ?? []) as {
    hat: string | null
    outfit: string | null
    acc: string | null
    gender: 'female' | 'male'
    hair: string | null
    hair_color: string | null
    top: string | null
  }[]
  const pick = rows
    .map((r) => ({ r, k: Math.random() }))
    .sort((a, b) => a.k - b.k)
    .slice(0, 6)
    .map(({ r }) => ({ gender: r.gender, hair: r.hair, hairColor: r.hair_color, top: r.top, outfit: r.outfit, hat: r.hat, acc: r.acc }))
  return NextResponse.json({ walkers: pick }, { headers: { 'Cache-Control': 'private, max-age=300' } })
}
