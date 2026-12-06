import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase'
import { SERVER_BANK } from '@/lib/hsk-practice/bank-server'
import { indexBank } from '@/lib/hsk-practice/assignment'
import { isOpenUi } from '@/lib/hsk-practice/answer'
import { regrade } from '@/lib/hsk-practice/overrides-server'
import { requireHskAdmin } from '@/lib/hsk-practice/admin-server'
import type { Json } from '@/types/database'

export const runtime = 'nodejs'

/** 운영자: 지금까지 고친 문항 목록(고친 날 최신순) */
export async function GET() {
  const g = await requireHskAdmin()
  if (g instanceof NextResponse) return g
  const { data, error } = await createAdminClient()
    .from('hsk_question_edits')
    .select('qid, answer, a, e, acc, updated_at')
    .order('updated_at', { ascending: false })
    .limit(500)
  if (error) return NextResponse.json({ error: '불러오지 못했어요.' }, { status: 500 })
  return NextResponse.json({ items: data ?? [] }, { headers: { 'Cache-Control': 'no-store' } })
}

const clip = (v: unknown, n: number) => (typeof v === 'string' ? v.trim().slice(0, n) : '')

/** 운영자: 정답·허용 답·해설을 고쳐 올린다 → 모든 학생에게 바로 반영, 이미 제출된 풀이는 다시 채점 */
export async function POST(req: Request) {
  const g = await requireHskAdmin()
  if (g instanceof NextResponse) return g
  let body: { qid?: unknown; answer?: unknown; a?: unknown; e?: unknown; acc?: unknown }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: '잘못된 JSON' }, { status: 400 })
  }
  const qid = typeof body.qid === 'string' ? body.qid.trim() : ''
  const hit = indexBank(SERVER_BANK).get(qid)
  if (!hit) return NextResponse.json({ error: '문항을 찾을 수 없어요.' }, { status: 404 })

  const open = isOpenUi(hit.q)
  let answer: string | null = null
  let a: number | null = null
  if (open) {
    answer = clip(body.answer, 100)
    if (!answer) return NextResponse.json({ error: '정답을 적어 주세요.' }, { status: 400 })
  } else {
    a = Number(body.a)
    if (!Number.isInteger(a) || a < 0 || a >= hit.q.o.length) return NextResponse.json({ error: '정답 번호가 올바르지 않아요.' }, { status: 400 })
  }
  const e = clip(body.e, 1000)
  const acc = open && Array.isArray(body.acc) ? [...new Set((body.acc as unknown[]).map((x) => clip(x, 100)).filter(Boolean))].slice(0, 30) : null

  const { error } = await createAdminClient()
    .from('hsk_question_edits')
    .upsert({ qid, answer, a, e, acc: acc as unknown as Json, updated_by: g.userId, updated_at: new Date().toISOString() }, { onConflict: 'qid' })
  if (error) {
    console.error('[api/hsk-practice/question-edits POST]', error)
    return NextResponse.json({ error: '저장하지 못했어요.' }, { status: 500 })
  }
  return NextResponse.json({ ok: true, regraded: await regrade(qid) })
}

/** 운영자: 고친 내용을 지우고 원래 문제로 되돌린다 */
export async function DELETE(req: Request) {
  const g = await requireHskAdmin()
  if (g instanceof NextResponse) return g
  const qid = new URL(req.url).searchParams.get('qid') ?? ''
  if (!qid) return NextResponse.json({ error: '문항 ID가 필요해요.' }, { status: 400 })
  const { error } = await createAdminClient().from('hsk_question_edits').delete().eq('qid', qid)
  if (error) return NextResponse.json({ error: '되돌리지 못했어요.' }, { status: 500 })
  return NextResponse.json({ ok: true, regraded: await regrade(qid) })
}
