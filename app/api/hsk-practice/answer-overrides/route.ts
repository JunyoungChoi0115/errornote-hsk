import { NextResponse } from 'next/server'
import { requireAuth, AuthError } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase'
import { SERVER_BANK } from '@/lib/hsk-practice/bank-server'
import { indexBank } from '@/lib/hsk-practice/assignment'
import { isOpenUi, isRight } from '@/lib/hsk-practice/answer'
import { gradingBank, loadOverrides } from '@/lib/hsk-practice/overrides-server'
import type { Json } from '@/types/database'

export const runtime = 'nodejs'

function authFail(err: unknown) {
  if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status })
  return NextResponse.json({ error: '인증 확인 실패' }, { status: 500 })
}

/** 교수자가 인정한 답 목록 { 문항ID: [답, …] } — 채점 화면이 허용 답에 합쳐 쓴다 */
export async function GET() {
  try {
    await requireAuth()
  } catch (err) {
    return authFail(err)
  }
  return NextResponse.json({ overrides: await loadOverrides() }, { headers: { 'Cache-Control': 'no-store' } })
}

type Graded = { id: string; chosen: string | null; correct: boolean }

/** 인정한 답이 바뀌면 그 문항이 들어 있는 풀이·과제 제출을 다시 채점한다 */
async function regrade(qid: string): Promise<number> {
  const admin = createAdminClient()
  const idx = indexBank(await gradingBank())
  let changed = 0
  for (const table of ['hsk_practice_reports', 'hsk_assignment_submissions'] as const) {
    const { data } = await admin.from(table).select('id, answers, score').contains('answers', [{ id: qid }]).limit(1000)
    for (const row of (data ?? []) as { id: string; answers: Json; score: number }[]) {
      const ans = (Array.isArray(row.answers) ? row.answers : []) as unknown as Graded[]
      const next = ans.map((a) => {
        const hit = idx.get(a.id)
        return hit ? { ...a, correct: isRight(hit.q, a.chosen) } : a
      })
      const score = next.filter((a) => a.correct).length
      if (score === row.score && next.every((a, i) => a.correct === ans[i]?.correct)) continue
      await admin.from(table).update({ answers: next as unknown as Json, score }).eq('id', row.id)
      changed++
    }
  }
  return changed
}

async function parse(req: Request) {
  let body: { qid?: unknown; answer?: unknown }
  try {
    body = await req.json()
  } catch {
    return { error: '잘못된 JSON' } as const
  }
  const qid = typeof body.qid === 'string' ? body.qid : ''
  const answer = typeof body.answer === 'string' ? body.answer.trim().slice(0, 100) : ''
  const hit = indexBank(SERVER_BANK).get(qid)
  if (!hit) return { error: '문항을 찾을 수 없어요.' } as const
  if (!isOpenUi(hit.q)) return { error: '직접 쓰기·어순 배열 문항만 답을 추가할 수 있어요.' } as const
  if (!answer) return { error: '인정할 답이 비어 있어요.' } as const
  return { qid, answer } as const
}

/** 교수: 학생이 쓴 답을 정답으로 인정 → 허용 답에 추가하고 관련 풀이 재채점 */
export async function POST(req: Request) {
  let auth
  try {
    auth = await requireAuth('professor')
  } catch (err) {
    return authFail(err)
  }
  const p = await parse(req)
  if ('error' in p) return NextResponse.json({ error: p.error }, { status: 400 })
  const { error } = await createAdminClient()
    .from('hsk_answer_overrides')
    .upsert({ qid: p.qid, answer: p.answer, created_by: auth.userId }, { onConflict: 'qid,answer', ignoreDuplicates: true })
  if (error) {
    console.error('[api/hsk-practice/answer-overrides POST]', error)
    return NextResponse.json({ error: '저장하지 못했어요.' }, { status: 500 })
  }
  return NextResponse.json({ ok: true, regraded: await regrade(p.qid) })
}

/** 교수: 인정 취소 */
export async function DELETE(req: Request) {
  try {
    await requireAuth('professor')
  } catch (err) {
    return authFail(err)
  }
  const p = await parse(req)
  if ('error' in p) return NextResponse.json({ error: p.error }, { status: 400 })
  const { error } = await createAdminClient().from('hsk_answer_overrides').delete().eq('qid', p.qid).eq('answer', p.answer)
  if (error) return NextResponse.json({ error: '취소하지 못했어요.' }, { status: 500 })
  return NextResponse.json({ ok: true, regraded: await regrade(p.qid) })
}
