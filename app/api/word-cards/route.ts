import { NextResponse } from 'next/server'
import { requireAuth, AuthError } from '@/lib/auth'
import { createAdminClient, createServerClient } from '@/lib/supabase'
import { getSnapshot, spendActivityCoins, awardActivityCoins } from '@/lib/gamification'
import { CARD_PULL_COST, IDIOM_RATE, type CardKind, type OwnedCard } from '@/lib/hsk-practice/word-cards'
import trendJson from '@/public/hsk-practice-data/trend.json'
import idiomJson from '@/public/hsk-practice-data/idiom.json'

export const runtime = 'nodejs'

// 단어 카드 뽑기 — 보석 20개로 신조어(일반)·성어(희귀) 카드 한 장. 아직 없는 카드가 먼저 나온다.
const POOL: Record<CardKind, string[]> = {
  trend: Array.from(new Set((trendJson as { h: string }[]).map((x) => x.h))),
  idiom: Array.from(new Set((idiomJson as { h: string }[]).map((x) => x.h))),
}

function authFail(err: unknown) {
  if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status })
  return NextResponse.json({ error: '인증 확인 실패' }, { status: 500 })
}

async function owned(userId: string): Promise<OwnedCard[]> {
  const { data } = await createServerClient()
    .from('word_cards')
    .select('card_key, kind, count, first_at')
    .eq('student_id', userId)
    .order('first_at', { ascending: false })
  return (data ?? []).map((r) => ({ key: r.card_key, kind: r.kind as CardKind, count: r.count, firstAt: r.first_at }))
}

/** 내 카드 + 보석 + 전체 수 */
export async function GET() {
  let auth
  try {
    auth = await requireAuth()
  } catch (err) {
    return authFail(err)
  }
  const [cards, snap] = await Promise.all([owned(auth.userId), getSnapshot(auth.userId).catch(() => null)])
  return NextResponse.json({
    cards,
    coins: snap?.activity_coins ?? 0,
    cost: CARD_PULL_COST,
    total: { trend: POOL.trend.length, idiom: POOL.idiom.length },
  })
}

/** 한 장 뽑기 */
export async function POST() {
  let auth
  try {
    auth = await requireAuth()
  } catch (err) {
    return authFail(err)
  }
  const snap = await getSnapshot(auth.userId).catch(() => null)
  if (!snap || snap.activity_coins < CARD_PULL_COST) {
    return NextResponse.json({ error: `보석이 부족해요 (💎${CARD_PULL_COST} 필요)` }, { status: 400 })
  }

  const mine = await owned(auth.userId)
  const have = new Set(mine.map((c) => c.key))
  const kind: CardKind = Math.random() < IDIOM_RATE ? 'idiom' : 'trend'
  const fresh = POOL[kind].filter((h) => !have.has(h))
  const pool = fresh.length ? fresh : POOL[kind]
  const key = pool[Math.floor(Math.random() * pool.length)]
  const isNew = !have.has(key)

  let balance: number
  try {
    balance = (await spendActivityCoins(auth.userId, CARD_PULL_COST)).activityCoins
  } catch (e) {
    console.error('[api/word-cards spend]', e)
    return NextResponse.json({ error: '보석을 쓰지 못했어요' }, { status: 500 })
  }

  const admin = createAdminClient()
  const prev = mine.find((c) => c.key === key)
  const { error } = prev
    ? await admin
        .from('word_cards')
        .update({ count: prev.count + 1, last_at: new Date().toISOString() })
        .match({ student_id: auth.userId, card_key: key })
    : await admin.from('word_cards').insert({ student_id: auth.userId, card_key: key, kind })
  if (error) {
    console.error('[api/word-cards save]', error)
    await awardActivityCoins(auth.userId, CARD_PULL_COST).catch(() => {})
    return NextResponse.json({ error: '카드를 저장하지 못했어요 (보석은 돌려드렸어요)' }, { status: 500 })
  }

  return NextResponse.json({
    card: { key, kind, count: (prev?.count ?? 0) + 1, firstAt: prev?.firstAt ?? new Date().toISOString() },
    isNew,
    balance,
  })
}
