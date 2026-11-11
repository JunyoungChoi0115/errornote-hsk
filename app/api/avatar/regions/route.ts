import { NextResponse } from 'next/server'
import { requireAuth, AuthError } from '@/lib/auth'
import { createAdminClient, createServerClient } from '@/lib/supabase'
import { awardActivityCoins } from '@/lib/gamification'
import { ALL_REGIONS_BONUS, ALL_REGIONS_ID, COSTUME_REGIONS, regionReward } from '@/lib/costume-regions'

// 의상 지도 보상 — GET: 받은 지역 목록 / POST { region }: 세트를 다 모았는지 서버에서 확인 후 1회 보석 지급
export const dynamic = 'force-dynamic'

function authFail(err: unknown) {
  if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status })
  return NextResponse.json({ error: '인증 실패' }, { status: 401 })
}

async function ownedCodes(userId: string): Promise<Set<string>> {
  const { data } = await createAdminClient().from('reward_inventory').select('reward_items(code)').eq('student_id', userId)
  const set = new Set<string>()
  for (const r of (data ?? []) as unknown as { reward_items: { code: string } | null }[]) if (r.reward_items?.code) set.add(r.reward_items.code)
  return set
}

export async function GET() {
  let auth
  try {
    auth = await requireAuth()
  } catch (err) {
    return authFail(err)
  }
  const { data } = await createServerClient().from('costume_region_claims').select('region').eq('student_id', auth.userId)
  return NextResponse.json({ claimed: (data ?? []).map((r) => r.region) })
}

export async function POST(req: Request) {
  let auth
  try {
    auth = await requireAuth()
  } catch (err) {
    return authFail(err)
  }
  const body = (await req.json().catch(() => ({}))) as { region?: string }
  const owned = await ownedCodes(auth.userId)
  let coins = 0
  if (body.region === ALL_REGIONS_ID) {
    if (!COSTUME_REGIONS.every((r) => r.items.every((c) => owned.has(c)))) return NextResponse.json({ error: '아직 다 채우지 않은 지역이 있어요' }, { status: 400 })
    coins = ALL_REGIONS_BONUS
  } else {
    const region = COSTUME_REGIONS.find((r) => r.id === body.region)
    if (!region) return NextResponse.json({ error: '알 수 없는 지역' }, { status: 400 })
    if (!region.items.every((c) => owned.has(c))) return NextResponse.json({ error: '아직 이 지역 의상을 다 모으지 않았어요' }, { status: 400 })
    coins = regionReward(region)
  }
  const { error } = await createAdminClient().from('costume_region_claims').insert({ student_id: auth.userId, region: body.region!, coins })
  if (error) {
    if (error.code === '23505') return NextResponse.json({ error: '이미 받은 보상이에요' }, { status: 409 })
    console.error('[api/avatar/regions POST]', error)
    return NextResponse.json({ error: '보상 기록 실패' }, { status: 500 })
  }
  const bal = await awardActivityCoins(auth.userId, coins)
  return NextResponse.json({ ok: true, coins, activityCoins: bal.activityCoins })
}
