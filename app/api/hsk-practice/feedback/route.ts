import { NextResponse } from 'next/server'
import { requireAuth, AuthError } from '@/lib/auth'
import { createServerClient } from '@/lib/supabase'

export const runtime = 'nodejs'

function authFail(err: unknown) {
  if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status })
  return NextResponse.json({ error: '인증 확인 실패' }, { status: 500 })
}

const clip = (v: unknown) => (typeof v === 'string' ? v.trim().slice(0, 2000) : '')

/** 별점·의견 보내기 */
export async function POST(req: Request) {
  let auth
  try {
    auth = await requireAuth()
  } catch (err) {
    return authFail(err)
  }
  let body: { rating?: unknown; pros?: unknown; cons?: unknown; suggestions?: unknown }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: '잘못된 JSON' }, { status: 400 })
  }
  const rating = Number(body.rating)
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return NextResponse.json({ error: '별점을 선택해 주세요.' }, { status: 400 })
  }
  const supabase = createServerClient()
  const { error } = await supabase.from('hsk_feedback').insert({
    user_id: auth.userId,
    email: auth.email,
    rating,
    pros: clip(body.pros),
    cons: clip(body.cons),
    suggestions: clip(body.suggestions),
  })
  if (error) {
    console.error('[api/hsk-practice/feedback POST]', error)
    return NextResponse.json({ error: '전송에 실패했어요. 잠시 후 다시 시도해 주세요.' }, { status: 500 })
  }
  return NextResponse.json({ ok: true }, { status: 201 })
}

/** 운영자 전용: 모든 피드백 (RLS 가 hsk_admins 로 막는다) */
export async function GET() {
  try {
    await requireAuth()
  } catch (err) {
    return authFail(err)
  }
  const supabase = createServerClient()
  const { data, error } = await supabase
    .from('hsk_feedback')
    .select('id, email, rating, pros, cons, suggestions, created_at')
    .order('created_at', { ascending: false })
    .limit(500)
  if (error) return NextResponse.json({ error: '피드백을 불러오지 못했어요' }, { status: 500 })
  return NextResponse.json({ items: data ?? [] })
}
