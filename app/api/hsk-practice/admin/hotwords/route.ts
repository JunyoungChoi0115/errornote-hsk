import { NextResponse } from 'next/server'
import { requireAuth, AuthError } from '@/lib/auth'
import { createAdminClient, createServerClient } from '@/lib/supabase'

export const runtime = 'nodejs'

// 운영자: 今日热词 직접 등록·목록·숨기기(AI 없이 단어를 늘린다).
const CATEGORIES = ['society', 'economy', 'entertainment', 'daily', 'game', 'meme'] as const
type Cat = (typeof CATEGORIES)[number]
const EXPOSURE_DAYS = 21

async function adminGuard() {
  let auth
  try {
    auth = await requireAuth()
  } catch (err) {
    if (err instanceof AuthError) return { fail: NextResponse.json({ error: err.message }, { status: err.status }) }
    return { fail: NextResponse.json({ error: '인증 확인 실패' }, { status: 500 }) }
  }
  const { data: me } = await createServerClient().from('hsk_admins').select('user_id').eq('user_id', auth.userId).maybeSingle()
  if (!me) return { fail: NextResponse.json({ error: '운영자만 쓸 수 있어요' }, { status: 403 }) }
  return { auth }
}

export async function GET() {
  const g = await adminGuard()
  if (g.fail) return g.fail
  const { data, error } = await createAdminClient()
    .from('hotwords')
    .select('id, term, category, pinyin, meaning, example, example_pinyin, example_meaning, status, first_seen, impressions, likes, dislikes')
    .order('created_at', { ascending: false })
    .limit(300)
  if (error) return NextResponse.json({ error: '불러오지 못했어요' }, { status: 500 })
  return NextResponse.json({ items: data ?? [] })
}

/** body: { items: [{ term, category, pinyin?, meaning?, example?, example_pinyin?, example_meaning?, literal? }] } — 같은 한자는 건너뛴다 */
export async function POST(req: Request) {
  const g = await adminGuard()
  if (g.fail) return g.fail
  const body = (await req.json().catch(() => ({}))) as { items?: unknown }
  const raw = Array.isArray(body.items) ? body.items.slice(0, 200) : []
  const s = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
  const until = new Date(Date.now() + EXPOSURE_DAYS * 86_400_000).toISOString().slice(0, 10)
  const rows = raw
    .map((r) => {
      const o = (r ?? {}) as Record<string, unknown>
      const category = (CATEGORIES as readonly string[]).includes(String(o.category)) ? (o.category as Cat) : 'meme'
      return {
        term: s(o.term, 30),
        category,
        pinyin: s(o.pinyin, 80) || null,
        meaning: s(o.meaning, 200) || null,
        example: s(o.example, 200) || null,
        example_pinyin: s(o.example_pinyin, 300) || null,
        example_meaning: s(o.example_meaning, 300) || null,
        literal: s(o.literal, 200) || null,
        status: 'active' as const,
        exposure_until: until,
      }
    })
    .filter((r) => r.term && r.meaning)
  if (!rows.length) return NextResponse.json({ error: '한자와 뜻이 있는 줄이 없어요.' }, { status: 400 })

  const admin = createAdminClient()
  const { data: existing } = await admin.from('hotwords').select('term').in('term', rows.map((r) => r.term))
  const have = new Set((existing ?? []).map((e) => e.term))
  const fresh = rows.filter((r, i) => !have.has(r.term) && rows.findIndex((x) => x.term === r.term) === i)
  if (!fresh.length) return NextResponse.json({ added: 0, skipped: rows.length })
  const { error } = await admin.from('hotwords').insert(fresh)
  if (error) {
    console.error('[api/hsk-practice/admin/hotwords POST]', error)
    return NextResponse.json({ error: '등록하지 못했어요' }, { status: 500 })
  }
  return NextResponse.json({ added: fresh.length, skipped: rows.length - fresh.length })
}

/** body: { id, status: 'active' | 'dormant' } — 숨기기/다시 보이기 */
export async function PATCH(req: Request) {
  const g = await adminGuard()
  if (g.fail) return g.fail
  const body = (await req.json().catch(() => ({}))) as { id?: unknown; status?: unknown }
  const id = typeof body.id === 'string' ? body.id : ''
  const status: 'active' | 'dormant' | null = body.status === 'dormant' ? 'dormant' : body.status === 'active' ? 'active' : null
  if (!id || !status) return NextResponse.json({ error: '잘못된 요청이에요' }, { status: 400 })
  const patch =
    status === 'active'
      ? { status: 'active' as const, dormant_at: null, exposure_until: new Date(Date.now() + EXPOSURE_DAYS * 86_400_000).toISOString().slice(0, 10) }
      : { status: 'dormant' as const, dormant_at: new Date().toISOString() }
  const { error } = await createAdminClient().from('hotwords').update(patch).eq('id', id)
  if (error) return NextResponse.json({ error: '바꾸지 못했어요' }, { status: 500 })
  return NextResponse.json({ ok: true })
}
