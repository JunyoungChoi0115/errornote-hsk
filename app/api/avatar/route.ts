import { NextResponse } from 'next/server'
import { requireAuth, AuthError } from '@/lib/auth'
import { createAdminClient, createServerClient } from '@/lib/supabase'

export const runtime = 'nodejs'

// 중국풍 아바타 — 의상 목록·보유·지금 입은 것(GET), 입히기/벗기(PUT {slot, code|null})
const SLOTS = ['hat', 'outfit', 'acc', 'bg'] as const
type Slot = (typeof SLOTS)[number]

function authFail(err: unknown) {
  if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status })
  return NextResponse.json({ error: '인증 확인 실패' }, { status: 500 })
}

async function owned(userId: string): Promise<Set<string>> {
  const { data } = await createAdminClient()
    .from('reward_inventory')
    .select('reward_items(code)')
    .eq('student_id', userId)
  const set = new Set<string>()
  for (const r of (data ?? []) as unknown as { reward_items: { code: string } | null }[]) if (r.reward_items?.code) set.add(r.reward_items.code)
  return set
}

const HAIRS = Array.from({ length: 18 }, (_, i) => `h${String(i + 1).padStart(2, '0')}`)
const TOPS = Array.from({ length: 16 }, (_, i) => `t${String(i).padStart(2, '0')}`)
const HAIR_COLORS = ['brown', 'black', 'chestnut', 'ash']
type LookRow = { hat: string | null; outfit: string | null; acc: string | null; bg: string | null; gender: 'female' | 'male'; hair: string | null; hair_color: string | null; top: string | null }

/** DB 행 → 화면용(hairColor) */
const toLooks = (r: Partial<LookRow> | null) => ({
  hat: r?.hat ?? null,
  outfit: r?.outfit ?? null,
  acc: r?.acc ?? null,
  bg: r?.bg ?? null,
  gender: r?.gender ?? 'female',
  // 예전 SVG 머리(m_*/f_*)는 새 그림 자료에 없어 기본 머리로
  hair: r?.hair && HAIRS.includes(r.hair) ? r.hair : null,
  hairColor: r?.hair_color ?? null,
  top: r?.top ?? null,
})

export async function GET() {
  let auth
  try {
    auth = await requireAuth()
  } catch (err) {
    return authFail(err)
  }
  const admin = createAdminClient()
  const [{ data: items }, have, { data: looks }, { data: stats }] = await Promise.all([
    admin.from('reward_items').select('code, slot, name_ko, name_zh, rarity, icon, sort_order').eq('category', 'costume').eq('in_pool', true).order('sort_order'),
    owned(auth.userId),
    createServerClient().from('avatar_looks').select('hat, outfit, acc, bg, gender, hair, hair_color, top').eq('student_id', auth.userId).maybeSingle(),
    createServerClient().from('gamification_stats').select('activity_coins').eq('student_id', auth.userId).maybeSingle(),
  ])
  return NextResponse.json({
    items: (items ?? []).map((i) => ({ ...i, owned: have.has(i.code) })),
    looks: toLooks(looks),
    coins: stats?.activity_coins ?? 0,
  })
}

/** 바꾸기 — { gender } | { hair } | { hairColor } | { top } | { slot, code|null } (의상은 가진 것만) */
export async function PUT(req: Request) {
  let auth
  try {
    auth = await requireAuth()
  } catch (err) {
    return authFail(err)
  }
  const body = (await req.json().catch(() => ({}))) as { slot?: string; code?: string | null; gender?: string; hair?: string | null; hairColor?: string | null; top?: string | null }
  const admin = createAdminClient()
  const { data: cur } = await admin.from('avatar_looks').select('hat, outfit, acc, bg, gender, hair, hair_color, top').eq('student_id', auth.userId).maybeSingle()
  const next: LookRow = {
    hat: cur?.hat ?? null,
    outfit: cur?.outfit ?? null,
    acc: cur?.acc ?? null,
    bg: cur?.bg ?? null,
    gender: (cur?.gender ?? 'female') as 'female' | 'male',
    hair: cur?.hair ?? null,
    hair_color: cur?.hair_color ?? null,
    top: cur?.top ?? null,
  }

  if (body.gender !== undefined) {
    if (body.gender !== 'female' && body.gender !== 'male') return NextResponse.json({ error: '알 수 없는 성별' }, { status: 400 })
    next.gender = body.gender
  } else if (body.hair !== undefined) {
    if (body.hair !== null && !HAIRS.includes(body.hair)) return NextResponse.json({ error: '알 수 없는 머리 모양' }, { status: 400 })
    next.hair = body.hair
  } else if (body.hairColor !== undefined) {
    if (body.hairColor !== null && !HAIR_COLORS.includes(body.hairColor)) return NextResponse.json({ error: '알 수 없는 머리 색' }, { status: 400 })
    next.hair_color = body.hairColor
  } else if (body.top !== undefined) {
    if (body.top !== null && !TOPS.includes(body.top)) return NextResponse.json({ error: '알 수 없는 옷' }, { status: 400 })
    next.top = body.top
  } else {
    const slot = body.slot as Slot
    if (!SLOTS.includes(slot)) return NextResponse.json({ error: '알 수 없는 자리' }, { status: 400 })
    const code = body.code ?? null
    if (code) {
      const { data: item } = await admin.from('reward_items').select('code, slot').eq('code', code).maybeSingle()
      if (!item || item.slot !== slot) return NextResponse.json({ error: '이 자리에 입힐 수 없는 아이템이에요' }, { status: 400 })
      if (!(await owned(auth.userId)).has(code)) return NextResponse.json({ error: '아직 없는 아이템이에요' }, { status: 403 })
    }
    next[slot] = code
  }

  const { error } = await admin.from('avatar_looks').upsert({ student_id: auth.userId, ...next, updated_at: new Date().toISOString() })
  if (error) {
    console.error('[api/avatar PUT]', error)
    return NextResponse.json({ error: '저장하지 못했어요' }, { status: 500 })
  }
  return NextResponse.json({ looks: toLooks(next) })
}
