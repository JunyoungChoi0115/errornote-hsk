import { NextResponse } from 'next/server'
import { requireAuth, AuthError } from '@/lib/auth'
import { createAdminClient, createServerClient } from '@/lib/supabase'
import { awardActivityCoins } from '@/lib/gamification'
import { kstToday } from '@/lib/hsk-practice/daily-writing'

export const runtime = 'nodejs'

// 오늘의 목표 보상 — 항목 하나 채우면 보석 10개, 셋 다 채우면 보너스 10개 (하루 최대 40 ≈ 뽑기 1회 + α).
// 항목·날짜별 한 번만(daily_goal_claims PK). 단어 카드는 서버 진도(hsk_progress)로 확인한다.
const GOAL_COINS = { writing: 10, quiz: 10, cards: 10, bonus: 10 } as const
type Item = keyof typeof GOAL_COINS
const ITEMS: Item[] = ['writing', 'quiz', 'cards', 'bonus']
const CARD_GOAL = 10

function authFail(err: unknown) {
  if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status })
  return NextResponse.json({ error: '인증 확인 실패' }, { status: 500 })
}

async function claimedToday(userId: string, date: string): Promise<Item[]> {
  const { data } = await createServerClient()
    .from('daily_goal_claims')
    .select('item')
    .eq('student_id', userId)
    .eq('goal_date', date)
  return (data ?? []).map((r) => r.item as Item)
}

/** 오늘 받은 보상 항목 */
export async function GET() {
  let auth
  try {
    auth = await requireAuth()
  } catch (err) {
    return authFail(err)
  }
  const date = kstToday()
  return NextResponse.json({ date, claimed: await claimedToday(auth.userId, date), coins: GOAL_COINS })
}

/** 항목 보상 받기 { item } */
export async function POST(req: Request) {
  let auth
  try {
    auth = await requireAuth()
  } catch (err) {
    return authFail(err)
  }
  const body = (await req.json().catch(() => ({}))) as { item?: string }
  const item = body.item as Item
  if (!ITEMS.includes(item)) return NextResponse.json({ error: '알 수 없는 목표' }, { status: 400 })

  const date = kstToday()
  const claimed = await claimedToday(auth.userId, date)
  if (claimed.includes(item)) return NextResponse.json({ awarded: 0, claimed })

  if (item === 'bonus' && !(['writing', 'quiz', 'cards'] as Item[]).every((i) => claimed.includes(i))) {
    return NextResponse.json({ error: '세 가지를 모두 채워야 보너스를 받아요' }, { status: 400 })
  }
  if (item === 'cards') {
    const { data } = await createServerClient().from('hsk_progress').select('data').eq('student_id', auth.userId).maybeSingle()
    const daily = (data?.data as { daily?: Record<string, { n?: number; r?: number }> } | null)?.daily ?? {}
    const day = daily[date]
    if ((Number(day?.n) || 0) + (Number(day?.r) || 0) < CARD_GOAL) {
      return NextResponse.json({ error: '단어 카드를 10장 채우면 받을 수 있어요' }, { status: 400 })
    }
  }

  // 먼저 기록(PK 로 동시 요청 중복 차단) → 성공했을 때만 적립
  const coins = GOAL_COINS[item]
  const { error } = await createAdminClient()
    .from('daily_goal_claims')
    .insert({ student_id: auth.userId, goal_date: date, item, coins })
  if (error) {
    if (error.code === '23505') return NextResponse.json({ awarded: 0, claimed })
    console.error('[api/daily-goal POST insert]', error)
    return NextResponse.json({ error: '보상 기록 실패' }, { status: 500 })
  }
  try {
    const bal = await awardActivityCoins(auth.userId, coins)
    return NextResponse.json({ awarded: coins, balance: bal.activityCoins, claimed: [...claimed, item] })
  } catch (e) {
    console.error('[api/daily-goal POST award]', e)
    await createAdminClient().from('daily_goal_claims').delete().match({ student_id: auth.userId, goal_date: date, item })
    return NextResponse.json({ error: '보석 적립 실패' }, { status: 500 })
  }
}
