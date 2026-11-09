import { NextResponse } from 'next/server'
import { requireAuth, AuthError } from '@/lib/auth'
import { createAdminClient, createServerClient } from '@/lib/supabase'
import { mapHotword } from '@/lib/hotwords'
import type { Database } from '@/types/database'

export const runtime = 'nodejs'

type HotwordRow = Database['public']['Tables']['hotwords']['Row']
const COLS =
  'id, term, category, pinyin, literal, meaning, example, origin, register_tag, sources, first_seen, status, exposure_until, dormant_at, impressions, likes, dislikes, created_at, example_pinyin, example_meaning'

// 今日热词 카드뉴스 — 넘겨 볼 수 있게 active 단어를 여러 개(최신순) 준다. 비추한 단어는 뺀다.
// GET /api/hotwords/deck?category=game
export async function GET(req: Request) {
  let auth
  try {
    auth = await requireAuth()
  } catch (err) {
    if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status })
    return NextResponse.json({ error: '인증 확인 실패' }, { status: 500 })
  }
  const category = new URL(req.url).searchParams.get('category')
  const admin = createAdminClient()
  let q = admin.from('hotwords').select(COLS).eq('status', 'active').order('first_seen', { ascending: false }).limit(20)
  if (category) q = q.eq('category', category as HotwordRow['category'])
  const [{ data, error }, { data: votes }] = await Promise.all([
    q,
    createServerClient().from('hotword_feedback').select('hotword_id, vote').eq('student_id', auth.userId),
  ])
  if (error) {
    console.error('[api/hotwords/deck]', error)
    return NextResponse.json({ error: '조회 실패' }, { status: 500 })
  }
  const disliked = new Set((votes ?? []).filter((v) => v.vote === 'dislike').map((v) => v.hotword_id))
  // 예문 병음·뜻(운영자 입력)도 함께 — 카드뉴스에서 바로 보여 준다
  const items = ((data ?? []) as HotwordRow[])
    .filter((r) => !disliked.has(r.id))
    .map((r) => ({ ...mapHotword(r), examplePinyin: r.example_pinyin ?? null, exampleMeaning: r.example_meaning ?? null }))
  return NextResponse.json({ items })
}
