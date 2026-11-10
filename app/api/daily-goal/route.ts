import { NextResponse } from 'next/server'
import { requireAuth, AuthError } from '@/lib/auth'
import { createAdminClient, createServerClient } from '@/lib/supabase'
import { awardActivityCoins } from '@/lib/gamification'
import { kstToday } from '@/lib/hsk-practice/daily-writing'
import { STREAK_DUP_COINS, STREAK_MILESTONES, goalStreak } from '@/lib/hsk-practice/word-cards'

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

async function getBalance(userId: string, fallback: number) {
  const { data } = await createServerClient().from('gamification_stats').select('activity_coins').eq('student_id', userId).maybeSingle()
  return { activityCoins: data?.activity_coins ?? fallback }
}

async function claimedToday(userId: string, date: string): Promise<Item[]> {
  const { data } = await createServerClient()
    .from('daily_goal_claims')
    .select('item')
    .eq('student_id', userId)
    .eq('goal_date', date)
  return (data ?? []).map((r) => r.item as Item)
}

/** 목표를 모두 채운 날(보너스 받은 날)들로 연속 달성일 계산 */
async function streakInfo(userId: string, today: string) {
  const supabase = createServerClient()
  const [{ data: bonus }, { data: got }] = await Promise.all([
    supabase.from('daily_goal_claims').select('goal_date').eq('student_id', userId).eq('item', 'bonus').order('goal_date', { ascending: false }).limit(60),
    supabase.from('goal_streak_rewards').select('milestone').eq('student_id', userId),
  ])
  const streak = goalStreak((bonus ?? []).map((r) => r.goal_date), today)
  const granted = (got ?? []).map((r) => r.milestone)
  return { streak, granted }
}

/** 연속 달성 마일스톤 보상 지급(꾸미기 아이템, 이미 있으면 보석) — 마일스톤당 1회 */
async function grantStreakRewards(userId: string, today: string) {
  const { streak, granted } = await streakInfo(userId, today)
  const admin = createAdminClient()
  const rewards: { days: number; label: string; icon: string; coins: number }[] = []
  for (const m of STREAK_MILESTONES) {
    if (streak < m.days || granted.includes(m.days)) continue
    const { data: item } = await admin.from('reward_items').select('id').eq('code', m.code).maybeSingle()
    let coins = 0
    if (item) {
      const { data: have } = await admin.from('reward_inventory').select('id').match({ student_id: userId, item_id: item.id }).maybeSingle()
      if (have) coins = STREAK_DUP_COINS
    } else coins = STREAK_DUP_COINS
    const { error } = await admin.from('goal_streak_rewards').insert({ student_id: userId, milestone: m.days, item_code: m.code, coins })
    if (error) continue // 동시 요청 등으로 이미 지급
    if (coins) await awardActivityCoins(userId, coins).catch((e) => console.error('[daily-goal streak coins]', e))
    else if (item) await admin.from('reward_inventory').insert({ student_id: userId, item_id: item.id })
    rewards.push({ days: m.days, label: m.label, icon: m.icon, coins })
  }
  return { streak, rewards }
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
  const [claimed, info] = await Promise.all([claimedToday(auth.userId, date), streakInfo(auth.userId, date)])
  return NextResponse.json({ date, claimed, coins: GOAL_COINS, streak: info.streak, granted: info.granted })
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
    let bal: { activityCoins: number } = await awardActivityCoins(auth.userId, coins)
    if (item === 'bonus') {
      const { streak, rewards } = await grantStreakRewards(auth.userId, date)
      if (rewards.some((r) => r.coins)) bal = await getBalance(auth.userId, bal.activityCoins)
      return NextResponse.json({ awarded: coins, balance: bal.activityCoins, claimed: [...claimed, item], streak, rewards })
    }
    return NextResponse.json({ awarded: coins, balance: bal.activityCoins, claimed: [...claimed, item] })
  } catch (e) {
    console.error('[api/daily-goal POST award]', e)
    await createAdminClient().from('daily_goal_claims').delete().match({ student_id: auth.userId, goal_date: date, item })
    return NextResponse.json({ error: '보석 적립 실패' }, { status: 500 })
  }
}
