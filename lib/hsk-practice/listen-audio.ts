'use client'

// HSK 듣기 지문 재생 — 서버 성우 음성(/api/tts, ElevenLabs)을 우선 쓰고(대화면 남·여 다른 목소리),
// 안 되면(키 없음·한도 초과) 기기 음성으로 읽는다. 기기 음성은 화자 표기(男：/女：)를 소리 내 읽지 않게 빼고,
// 화자가 바뀌는 곳에서 잠깐 쉰다. 한 번 만든 음성은 기억해 두고 다시 누르면 바로 재생한다.
import { speak as browserSpeak, ttsSupported } from './tts'

let serverOff = false
const cache = new Map<string, string>() // text → object URL
let current: HTMLAudioElement | null = null

/** 화자 표기를 뺀 기기 음성용 문장들(화자별로 나눔) */
export function spokenTurns(text: string): string[] {
  return text
    .split(/\s*[男女]\s*\d*\s*[：:]\s*/)
    .map((t) => t.trim())
    .filter(Boolean)
}

function speakTurnsInBrowser(text: string) {
  if (!ttsSupported()) return
  const turns = spokenTurns(text)
  window.speechSynthesis.cancel()
  // 대화는 차례로(쉼표로 이어 붙이면 한 숨에 읽어 어색하다) — 문장 사이에 자연스러운 쉼
  turns.forEach((t, i) => {
    const u = new SpeechSynthesisUtterance(t)
    u.lang = 'zh-CN'
    u.rate = 0.85
    // 남·여 대화는 높이로 구분(기기 음성 하나뿐일 때)
    if (/^\s*男/.test(text) ? i % 2 === 0 : i % 2 === 1) u.pitch = 0.75
    window.speechSynthesis.speak(u)
  })
}

export function stopListening() {
  try {
    current?.pause()
  } catch {
    /* noop */
  }
  if (ttsSupported()) window.speechSynthesis.cancel()
}

/** 듣기 지문 재생. onState 로 '생성 중' 표시를 할 수 있다. */
export async function playListening(text: string, onState?: (s: 'loading' | 'playing' | 'idle') => void): Promise<void> {
  stopListening()
  if (!text.trim()) return
  if (serverOff) {
    speakTurnsInBrowser(text)
    onState?.('idle')
    return
  }
  try {
    let url = cache.get(text)
    if (!url) {
      onState?.('loading')
      const r = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      })
      if (!r.ok) throw new Error(String(r.status))
      url = URL.createObjectURL(await r.blob())
      cache.set(text, url)
    }
    const a = new Audio(url)
    current = a
    a.onended = () => onState?.('idle')
    onState?.('playing')
    await a.play()
  } catch {
    serverOff = true
    onState?.('idle')
    speakTurnsInBrowser(text)
  }
}

// 기존 browserSpeak 를 쓰는 곳과 이름이 겹치지 않게 다시 내보낸다
export { browserSpeak }
