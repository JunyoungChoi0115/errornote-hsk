import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase'

// 신조어 예문 원어민 확인 설문 — 로그인 없이 공개.
//   GET  ?batch=N : 그 주(없으면 가장 최근) 단어·예문 후보 목록 + 지금까지 평가 수
//   POST          : { clientId, rater?, answers: [{ id, score, register?, fix? }], proposals: [{ word, sentence }] }
// 같은 기기(clientId)는 한 예문에 한 번만 평가(다시 내면 덮어씀).
export const dynamic = 'force-dynamic'

const REG = ['chat', 'talk', 'formal', 'none'] as const
const clip = (s: unknown, n: number) => (typeof s === 'string' ? s.trim().slice(0, n) : '')

export async function GET(req: Request) {
  const db = createAdminClient()
  const q = new URL(req.url).searchParams.get('batch')
  let batch = q ? Number(q) : NaN
  if (!Number.isFinite(batch)) {
    const { data } = await db.from('trend_survey_words').select('batch').order('batch', { ascending: false }).limit(1)
    batch = data?.[0]?.batch ?? 0
  }
  const [{ data: words }, { data: cands }] = await Promise.all([
    db.from('trend_survey_words').select('word, pinyin, gloss').eq('batch', batch).order('created_at'),
    db.from('trend_survey_candidates').select('id, word, sentence, src').eq('batch', batch).eq('status', 'open'),
  ])
  const ids = (cands ?? []).map((c) => c.id)
  const counts = new Map<string, number>()
  if (ids.length) {
    const { data: rs } = await db.from('trend_survey_ratings').select('candidate_id').in('candidate_id', ids)
    for (const r of rs ?? []) counts.set(r.candidate_id, (counts.get(r.candidate_id) ?? 0) + 1)
  }
  return NextResponse.json({
    batch,
    words: (words ?? []).map((w) => ({
      ...w,
      cands: (cands ?? []).filter((c) => c.word === w.word).map((c) => ({ id: c.id, sentence: c.sentence, src: c.src, n: counts.get(c.id) ?? 0 })),
    })),
  })
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as {
    clientId?: string
    rater?: string
    batch?: number
    answers?: { id?: string; score?: number; register?: string; fix?: string }[]
    proposals?: { word?: string; sentence?: string }[]
  } | null
  const clientId = clip(body?.clientId, 64)
  if (!body || clientId.length < 8) return NextResponse.json({ error: 'bad request' }, { status: 400 })
  const rater = clip(body.rater, 40) || null
  const answers = (body.answers ?? [])
    .slice(0, 200)
    .filter((a) => typeof a.id === 'string' && /^[0-9a-f-]{36}$/.test(a.id) && Number.isInteger(a.score) && a.score! >= 1 && a.score! <= 5)
    .map((a) => ({
      candidate_id: a.id!,
      client_id: clientId,
      rater,
      score: a.score!,
      register: (REG as readonly string[]).includes(a.register ?? '') ? (a.register as (typeof REG)[number]) : null,
      fix: clip(a.fix, 300) || null,
    }))
  const batch = Number.isInteger(body.batch) ? body.batch! : 0
  const proposals = (body.proposals ?? [])
    .slice(0, 60)
    .map((p) => ({ batch, word: clip(p.word, 40), sentence: clip(p.sentence, 300), client_id: clientId, rater }))
    .filter((p) => p.word && p.sentence.length >= 2)
  if (!answers.length && !proposals.length) return NextResponse.json({ error: 'empty' }, { status: 400 })

  const db = createAdminClient()
  if (answers.length) {
    const { error } = await db.from('trend_survey_ratings').upsert(answers, { onConflict: 'candidate_id,client_id' })
    if (error) {
      console.error('[api/trend-survey ratings]', error)
      return NextResponse.json({ error: 'save failed' }, { status: 500 })
    }
  }
  if (proposals.length) {
    const { error } = await db.from('trend_survey_proposals').insert(proposals)
    if (error) console.error('[api/trend-survey proposals]', error)
  }
  return NextResponse.json({ ok: true, saved: answers.length, proposed: proposals.length })
}
