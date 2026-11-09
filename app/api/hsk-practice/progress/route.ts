import { NextResponse } from 'next/server'
import { requireAuth, AuthError } from '@/lib/auth'
import { createServerClient } from '@/lib/supabase'
import { addXp, updateStreak, XP_FOR_CORRECT_QUIZ } from '@/lib/gamification'
import { friendStatsOf, normProgress } from '@/lib/hsk-practice/progress'
import type { Json } from '@/types/database'

export const runtime = 'nodejs'

// 진도 JSON 상한 — 원본 사이트 기준 수년 치 기록도 수백 KB 수준
const MAX_BYTES = 1_000_000
// 한 번 저장에 반영할 정답 XP 상한(조작 방지)
const MAX_CORRECT_PER_SAVE = 30

function authFail(err: unknown) {
  if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status })
  return NextResponse.json({ error: '인증 확인 실패' }, { status: 500 })
}

/** 내 HSK 연습 진도 */
export async function GET() {
  let auth
  try {
    auth = await requireAuth()
  } catch (err) {
    return authFail(err)
  }
  const supabase = createServerClient()
  const { data, error } = await supabase
    .from('hsk_progress')
    .select('data, updated_at')
    .eq('student_id', auth.userId)
    .maybeSingle()
  if (error) {
    console.error('[api/hsk-practice/progress GET]', error)
    return NextResponse.json({ error: '진도를 불러오지 못했어요' }, { status: 500 })
  }
  return NextResponse.json({ data: normProgress(data?.data ?? null), updatedAt: data?.updated_at ?? null })
}

/**
 * 진도 저장. body: { data, activity?: { studied?: boolean, correct?: number } }
 * - activity.studied / correct 가 있으면 errornote 연속 학습일(gamification_stats)을 갱신하고
 *   맞힌 문제 수만큼 XP 를 준다(앱 전체 연속일·레벨과 하나로 합침).
 * - 친구 비교를 켠 경우 friend_stats 도 함께 갱신한다.
 */
export async function PUT(req: Request) {
  let auth
  try {
    auth = await requireAuth()
  } catch (err) {
    return authFail(err)
  }

  const text = await req.text()
  if (text.length > MAX_BYTES) return NextResponse.json({ error: '진도 데이터가 너무 커요' }, { status: 413 })
  let body: { data?: unknown; activity?: { studied?: unknown; correct?: unknown } }
  try {
    body = JSON.parse(text)
  } catch {
    return NextResponse.json({ error: '잘못된 JSON' }, { status: 400 })
  }

  const progress = normProgress(body.data)
  const supabase = createServerClient()
  const { error } = await supabase.from('hsk_progress').upsert({
    student_id: auth.userId,
    data: progress as unknown as Json,
    updated_at: new Date().toISOString(),
  })
  if (error) {
    console.error('[api/hsk-practice/progress PUT]', error)
    return NextResponse.json({ error: '진도 저장 실패' }, { status: 500 })
  }

  let streakDays: number | null = null
  const act = body.activity
  if (act && (act.studied === true || (typeof act.correct === 'number' && act.correct > 0))) {
    try {
      streakDays = (await updateStreak(auth.userId)).streakDays
    } catch (err) {
      console.warn('[api/hsk-practice/progress] 스트릭 갱신 실패(비치명):', err)
    }
    const correct = typeof act.correct === 'number' ? Math.min(Math.floor(act.correct), MAX_CORRECT_PER_SAVE) : 0
    if (correct > 0) {
      try {
        await addXp(auth.userId, correct * XP_FOR_CORRECT_QUIZ)
      } catch (err) {
        console.warn('[api/hsk-practice/progress] XP 부여 실패(비치명):', err)
      }
    }
  }

  if (progress.settings.friendOn && progress.settings.nick) {
    const { error: fe } = await supabase.from('friend_stats').upsert(
      {
        user_id: auth.userId,
        nickname: progress.settings.nick.slice(0, 20),
        updated_at: new Date().toISOString(),
        ...friendStatsOf(progress),
      },
      { onConflict: 'user_id' },
    )
    if (fe) console.warn('[api/hsk-practice/progress] 친구 통계 동기화 실패(비치명):', fe)
  }

  return NextResponse.json({ ok: true, streakDays })
}
