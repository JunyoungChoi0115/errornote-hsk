'use client'

// 브라우저 음성 합성(중국어) — 원본 HSK 사이트와 동일하게 무료 Web Speech API 를 쓴다.
// (errornote 의 ElevenLabs /api/tts 는 HSK 실전 듣기 전용이라 여기선 쓰지 않는다.)

let zhVoice: SpeechSynthesisVoice | null = null
let inited = false

export function ttsSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

function pickVoice() {
  if (!ttsSupported()) return
  const v = speechSynthesis.getVoices()
  zhVoice =
    v.find((x) => /zh[-_]?CN/i.test(x.lang)) ||
    v.find((x) => /zh[-_]?(TW|HK)/i.test(x.lang)) ||
    v.find((x) => (x.lang || '').toLowerCase().startsWith('zh')) ||
    null
}

export function speak(text: string) {
  if (!ttsSupported()) return
  if (!inited) {
    inited = true
    pickVoice()
    speechSynthesis.onvoiceschanged = pickVoice
  }
  try {
    speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.lang = 'zh-CN'
    u.rate = 0.82
    u.pitch = 1
    if (zhVoice) u.voice = zhVoice
    speechSynthesis.speak(u)
  } catch {
    /* 일부 브라우저는 사용자 동작 없이 재생 거부 */
  }
}
