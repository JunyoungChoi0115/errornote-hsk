import { NextResponse } from 'next/server'
import { requireAuth, AuthError } from '@/lib/auth'
import { completeJSON, FAST_MODEL_ID } from '@/lib/claude'
import { extractFirstJsonObject } from '@/lib/parser'
import { isAiConfigured } from '@/lib/ai-available'

export const runtime = 'nodejs'
export const maxDuration = 20

// 今日热词 예문의 병음·한국어 뜻 — 빠른 모델로 만들고, 같은 서버 인스턴스에선 메모리에 캐시한다.
const cache = new Map<string, { pinyin: string; meaning: string }>()
const MAX = 120

const SYSTEM = `너는 중국어 교사다. 주어진 중국어 예문에 대해 JSON 하나만 출력한다.
형식: {"pinyin": "성조 부호를 붙인 병음(단어 단위로 띄어 쓰고 문장부호 유지)", "meaning": "자연스러운 한국어 번역 한 문장"}
설명·코드펜스 없이 JSON 만.`

export async function POST(req: Request) {
  try {
    await requireAuth()
  } catch (err) {
    if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status })
    return NextResponse.json({ error: '인증 확인 실패' }, { status: 500 })
  }
  const body = (await req.json().catch(() => ({}))) as { text?: unknown }
  const text = typeof body.text === 'string' ? body.text.trim().slice(0, MAX) : ''
  if (!text) return NextResponse.json({ error: 'text 는 필수입니다' }, { status: 400 })

  // 무료 모드(AI 키 없음)면 바로 돌려보낸다 — 화면은 예문만 보여 준다
  if (!isAiConfigured()) return NextResponse.json({ error: 'ai_off' }, { status: 503 })

  const hit = cache.get(text)
  if (hit) return NextResponse.json(hit)

  try {
    const out = await completeJSON(
      {
        system: SYSTEM,
        messages: [{ role: 'user', content: text }],
        maxTokens: 400,
        model: FAST_MODEL_ID,
      },
      (raw) => {
        const j = JSON.parse(extractFirstJsonObject(raw) ?? '') as { pinyin?: unknown; meaning?: unknown }
        const pinyin = typeof j.pinyin === 'string' ? j.pinyin.trim() : ''
        const meaning = typeof j.meaning === 'string' ? j.meaning.trim() : ''
        if (!pinyin || !meaning) throw new Error('병음/뜻 없음')
        return { pinyin, meaning }
      },
    )
    if (cache.size > 500) cache.clear()
    cache.set(text, out)
    return NextResponse.json(out)
  } catch (err) {
    console.error('[api/hotwords/example-gloss]', err)
    return NextResponse.json({ error: '예문 풀이를 만들지 못했어요' }, { status: 502 })
  }
}
