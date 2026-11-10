// AI(Claude) 키가 실제로 쓸 수 있는 값인지 — 비어 있거나 자리표시 문구(한글 등)면 무료 모드로 본다.
// (새 파일: lib/ 기존 로직은 건드리지 않는다)
export function isAiConfigured(): boolean {
  const k = process.env.ANTHROPIC_API_KEY ?? ''
  return /^sk-ant-[\x21-\x7e]+$/.test(k.trim())
}

export const AI_OFF_MESSAGE =
  'AI 기능을 쓰지 않는 무료 모드예요. 개념은 문법 탭에서, 문제 풀이는 문제은행으로 연습할 수 있어요.'

/** AI 기능 API 공통 — 무료 모드면 바로 503 안내(키 오류로 알아보기 힘든 메시지가 나가지 않게) */
export function aiOffResponse(): Response {
  return Response.json({ error: AI_OFF_MESSAGE, code: 'ai_off' }, { status: 503 })
}
