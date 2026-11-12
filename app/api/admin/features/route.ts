import { NextResponse } from 'next/server'
import { requireAuth, AuthError } from '@/lib/auth'
import { createAdminClient, createServerClient } from '@/lib/supabase'
import { FEATURES, defaultVisibility, type FeatureVisibility } from '@/lib/features'

export const runtime = 'nodejs'

/** 운영자 전용: 기능별 공개 여부 보기·바꾸기 */
async function adminOnly() {
  let auth
  try {
    auth = await requireAuth()
  } catch (err) {
    if (err instanceof AuthError) return { res: NextResponse.json({ error: err.message }, { status: err.status }) }
    return { res: NextResponse.json({ error: '인증 확인 실패' }, { status: 500 }) }
  }
  const { data: me } = await createServerClient().from('hsk_admins').select('user_id').eq('user_id', auth.userId).maybeSingle()
  if (!me) return { res: NextResponse.json({ error: '운영자만 바꿀 수 있어요' }, { status: 403 }) }
  return { userId: auth.userId }
}

export async function GET() {
  const a = await adminOnly()
  if ('res' in a) return a.res
  const { data } = await createAdminClient().from('feature_flags').select('key, visibility, updated_at')
  const rows = new Map((data as { key: string; visibility: FeatureVisibility; updated_at: string }[] | null)?.map((r) => [r.key, r]) ?? [])
  return NextResponse.json({
    features: FEATURES.map((f) => ({
      key: f.key,
      label: f.label,
      routes: f.routes,
      state: f.state,
      audience: f.audience ?? 'student',
      note: f.note ?? null,
      visibility: rows.get(f.key)?.visibility ?? defaultVisibility(f),
      custom: rows.has(f.key),
    })),
  })
}

export async function POST(req: Request) {
  const a = await adminOnly()
  if ('res' in a) return a.res
  const body = (await req.json().catch(() => ({}))) as { key?: string; visibility?: string; reset?: boolean }
  const f = FEATURES.find((x) => x.key === body.key)
  if (!f) return NextResponse.json({ error: '없는 기능이에요' }, { status: 400 })
  const db = createAdminClient()
  if (body.reset) {
    await db.from('feature_flags').delete().eq('key', f.key)
    return NextResponse.json({ ok: true, visibility: defaultVisibility(f) })
  }
  if (body.visibility !== 'on' && body.visibility !== 'admin') return NextResponse.json({ error: '잘못된 값' }, { status: 400 })
  const { error } = await db
    .from('feature_flags')
    .upsert({ key: f.key, visibility: body.visibility, updated_by: a.userId, updated_at: new Date().toISOString() })
  if (error) {
    console.error('[api/admin/features]', error)
    return NextResponse.json({ error: '저장하지 못했어요' }, { status: 500 })
  }
  return NextResponse.json({ ok: true, visibility: body.visibility })
}
