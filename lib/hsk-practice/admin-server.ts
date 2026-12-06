// 서버 전용: hsk_admins 에 등록된 운영자인지 확인한다.
import { requireAuth, AuthError } from '@/lib/auth'
import { createServerClient } from '@/lib/supabase'
import { NextResponse } from 'next/server'

export async function requireHskAdmin(): Promise<{ userId: string } | NextResponse> {
  let auth
  try {
    auth = await requireAuth()
  } catch (err) {
    if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status })
    return NextResponse.json({ error: '인증 확인 실패' }, { status: 500 })
  }
  const { data: me } = await createServerClient().from('hsk_admins').select('user_id').eq('user_id', auth.userId).maybeSingle()
  if (!me) return NextResponse.json({ error: '운영자만 할 수 있어요' }, { status: 403 })
  return { userId: auth.userId }
}
