import { NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
import { requireAuth, AuthError } from '@/lib/auth'
import { generateHskQuestion, logHskQuestion } from '@/lib/hsk-generate'
import { isHskArea, isHskLevel, isHskMode } from '@/lib/hsk'
import { AI_OFF_MESSAGE, isAiConfigured } from '@/lib/ai-available'
import type { HskGenerateResponse } from '@/types/hsk'

export const runtime = 'nodejs'
export const maxDuration = 60

// 실전 HSK 문제 생성 + 로그 (docs/dashboard-features.md §1)
// 기출 유형 학습 기반 AI 생성 문제 1개를 만들어 hsk_generated_questions 에 스냅샷 저장.
export async function POST(req: Request) {
  let auth
  try {
    auth = await requireAuth('student')
  } catch (err) {
    if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status })
    return NextResponse.json({ error: '인증 확인 실패' }, { status: 500 })
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: '잘못된 JSON' }, { status: 400 })
  }

  const obj = (body ?? {}) as Record<string, unknown>
  const level = Number(obj.level)
  const { area, mode } = obj
  if (!isHskLevel(level) || !isHskArea(area) || !isHskMode(mode)) {
    return NextResponse.json({ error: 'level(3~6)/area/mode 가 유효하지 않습니다' }, { status: 400 })
  }
  if (area === 'speaking') {
    return NextResponse.json({ error: '말하기 영역은 아직 지원하지 않습니다' }, { status: 400 })
  }
  if (area === 'listening') {
    return NextResponse.json({ error: '듣기는 /api/hsk/listening/generate 를 사용하세요' }, { status: 400 })
  }

  if (!isAiConfigured()) {
    return NextResponse.json({ error: AI_OFF_MESSAGE, code: 'ai_off' }, { status: 503 })
  }

  try {
    const question = await generateHskQuestion(level, area, mode)
    const logId = await logHskQuestion(auth.userId, question)
    const res: HskGenerateResponse = { question, logId: logId ?? undefined }
    return NextResponse.json(res)
  } catch (err) {
    console.error('[api/hsk/generate]', err)
    if (err instanceof Error && err.message.includes('ANTHROPIC_API_KEY')) {
      return NextResponse.json(
        { error: 'AI 키(ANTHROPIC_API_KEY)가 서버에 설정되지 않아 문제를 만들 수 없어요. 운영자에게 알려 주세요.' },
        { status: 503 },
      )
    }
    // 키 값에 한글 등 영문이 아닌 글자가 섞이면 HTTP 헤더로 보낼 수 없어 이 오류가 난다(자리표시 문구를 넣은 경우)
    if (err instanceof Error && err.message.includes('ByteString')) {
      return NextResponse.json(
        { error: 'AI 키(ANTHROPIC_API_KEY) 값이 올바르지 않아요(한글 등이 들어 있음). sk-ant- 로 시작하는 실제 키를 넣어야 해요.' },
        { status: 503 },
      )
    }
    if (err instanceof Anthropic.RateLimitError) {
      return NextResponse.json({ error: 'AI 호출 한도를 넘었어요. 잠시 후 다시 시도해 주세요.' }, { status: 429 })
    }
    if (err instanceof Anthropic.APIError) {
      return NextResponse.json({ error: `AI 오류(${err.status ?? '?'}): ${err.message}` }, { status: 502 })
    }
    return NextResponse.json({ error: 'HSK 문제 생성 실패' }, { status: 500 })
  }
}
