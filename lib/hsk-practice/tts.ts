'use client'

// 브라우저 음성 합성(중국어) — 원본 HSK 사이트와 동일하게 무료 Web Speech API 를 쓴다.
// (errornote 의 ElevenLabs /api/tts 는 HSK 실전 듣기 전용이라 여기선 쓰지 않는다.)

let zhVoices: SpeechSynthesisVoice[] = []
let inited = false

export type VoiceGender = 'female' | 'male'

// 기기마다 음성 이름이 달라 성별 정보가 없다 — 알려진 남성 음성 이름으로 고르고,
// 남성 음성이 없으면 같은 음성의 높이(pitch)를 낮춰 남성처럼 들리게 한다.
const MALE_HINTS = /male|男|kangkang|yunxi|yunjian|yunyang|yunfeng|yunhao|yunze|yunye|yunxia|liang|zhiwei|li-mu|cmn-cn-x-ccd|cmn-cn-x-cce|zh-cn-x-ccd|zh-cn-x-cce/i
const FEMALE_HINTS = /female|女|xiaoxiao|xiaoyi|huihui|yaoyao|tingting|meijia|sinji|xiaochen|xiaohan|xiaomo|xiaorui|lili|cmn-cn-x-ccc|cmn-cn-x-ssa/i

export function ttsSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

function loadVoices() {
  if (!ttsSupported()) return
  const all = speechSynthesis.getVoices()
  const cn = all.filter((x) => /zh[-_]?CN|cmn/i.test(x.lang))
  zhVoices = cn.length ? cn : all.filter((x) => (x.lang || '').toLowerCase().startsWith('zh'))
}

function pickVoice(gender: VoiceGender): { voice: SpeechSynthesisVoice | null; pitch: number } {
  if (!zhVoices.length) loadVoices()
  const male = zhVoices.find((v) => MALE_HINTS.test(`${v.name} ${v.voiceURI}`) && !/female|女/i.test(v.name))
  const female = zhVoices.find((v) => FEMALE_HINTS.test(`${v.name} ${v.voiceURI}`)) ?? zhVoices.find((v) => v !== male)
  if (gender === 'male') return male ? { voice: male, pitch: 1 } : { voice: female ?? zhVoices[0] ?? null, pitch: 0.55 }
  return { voice: female ?? zhVoices[0] ?? null, pitch: 1 }
}

/** 기기 음성으로 중국어 읽기. gender 를 주면 남/여 음성을 고른다(없으면 높낮이로 흉내). */
export function speak(text: string, gender: VoiceGender = 'female', rate = 0.82) {
  if (!ttsSupported()) return
  if (!inited) {
    inited = true
    loadVoices()
    speechSynthesis.onvoiceschanged = loadVoices
  }
  try {
    speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.lang = 'zh-CN'
    u.rate = rate
    const { voice, pitch } = pickVoice(gender)
    u.pitch = pitch
    if (voice) u.voice = voice
    speechSynthesis.speak(u)
  } catch {
    /* 일부 브라우저는 사용자 동작 없이 재생 거부 */
  }
}
