// HSK 3.0 쓰기 연습 — 작문과 자동 첨삭 결과 저장·조회·삭제 (본인 것만)
import { NextResponse } from 'next/server'
import { requireAuth, AuthError } from '@/lib/auth'
import { createServerClient } from '@/lib/supabase'
import type { Json } from '@/types/database'

export const runtime = 'nodejs'

function authFail(err: unknown) {
  if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status })
  return NextResponse.json({ error: '인증 확인 실패' }, { status: 500 })
}
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
const arr = (v: unknown, max: number): Json => (Array.isArray(v) ? (v.slice(0, max) as Json) : [])

export async function GET() {
  let auth
  try {
    auth = await requireAuth()
  } catch (err) {
    return authFail(err)
  }
  const { data, error } = await createServerClient()
    .from('hsk30_essays')
    .select('id, level, part, kind, prompt, body, char_count, target, checks, issues, revised, created_at')
    .eq('user_id', auth.userId)
    .order('created_at', { ascending: false })
    .limit(30)
  if (error) {
    console.error('[api/hsk30/essays GET]', error)
    return NextResponse.json({ error: '기록을 불러오지 못했어요.' }, { status: 500 })
  }
  return NextResponse.json({ items: data ?? [] })
}

export async function POST(req: Request) {
  let auth
  try {
    auth = await requireAuth()
  } catch (err) {
    return authFail(err)
  }
  let b: Record<string, unknown>
  try {
    b = await req.json()
  } catch {
    return NextResponse.json({ error: '잘못된 JSON' }, { status: 400 })
  }
  const level = b.level === 6 ? 6 : 5
  const part = b.part === 2 ? 2 : 1
  const body = str(b.body, 4000)
  if (!body) return NextResponse.json({ error: '작문 내용이 비어 있어요.' }, { status: 400 })
  const { data, error } = await createServerClient()
    .from('hsk30_essays')
    .insert({
      user_id: auth.userId,
      level,
      part,
      kind: str(b.kind, 40) || '작문',
      prompt: str(b.prompt, 600),
      body,
      char_count: typeof b.char_count === 'number' ? Math.max(0, Math.floor(b.char_count)) : 0,
      target: typeof b.target === 'number' ? Math.max(0, Math.floor(b.target)) : 0,
      checks: arr(b.checks, 10),
      issues: arr(b.issues, 40),
      revised: str(b.revised, 4000) || null,
    })
    .select('id, created_at')
    .single()
  if (error) {
    console.error('[api/hsk30/essays POST]', error)
    return NextResponse.json({ error: '저장하지 못했어요. 잠시 후 다시 시도해 주세요.' }, { status: 500 })
  }
  return NextResponse.json({ ok: true, id: data.id, created_at: data.created_at })
}

export async function DELETE(req: Request) {
  let auth
  try {
    auth = await requireAuth()
  } catch (err) {
    return authFail(err)
  }
  const id = new URL(req.url).searchParams.get('id') ?? ''
  if (!/^[0-9a-f-]{36}$/.test(id)) return NextResponse.json({ error: '잘못된 요청' }, { status: 400 })
  const { error } = await createServerClient().from('hsk30_essays').delete().eq('id', id).eq('user_id', auth.userId)
  if (error) return NextResponse.json({ error: '지우지 못했어요.' }, { status: 500 })
  return NextResponse.json({ ok: true })
}
