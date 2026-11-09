// 테마(시스템/라이트/다크) · 배경 계절(자동/봄/여름/가을/겨울) 환경설정.
// HSK 대비 사이트와 같은 방식: <html data-theme="light|dark"> (system 이면 속성 없음),
// <html data-season="spring|summer|autumn|winter">. 값은 이 브라우저의 localStorage 에만 저장한다.

export type ThemePref = 'system' | 'light' | 'dark'
export type Season = 'spring' | 'summer' | 'autumn' | 'winter'
export type SeasonPref = 'auto' | Season

export const THEME_KEY = 'theme'
export const SEASON_KEY = 'season'
export const SEASON_EVENT = 'en:season-change'

export const THEME_OPTIONS: { value: ThemePref; label: string }[] = [
  { value: 'system', label: '시스템' },
  { value: 'light', label: '라이트' },
  { value: 'dark', label: '다크' },
]

export const SEASON_OPTIONS: { value: SeasonPref; label: string }[] = [
  { value: 'auto', label: '자동' },
  { value: 'spring', label: '봄' },
  { value: 'summer', label: '여름' },
  { value: 'autumn', label: '가을' },
  { value: 'winter', label: '겨울' },
]

export function autoSeason(d = new Date()): Season {
  const m = d.getMonth() + 1
  return m >= 3 && m <= 5 ? 'spring' : m >= 6 && m <= 8 ? 'summer' : m >= 9 && m <= 11 ? 'autumn' : 'winter'
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    /* 사생활 보호 모드 등 — 무시하고 화면 상태만 바꾼다 */
  }
}

export function getThemePref(): ThemePref {
  const v = read(THEME_KEY)
  return v === 'light' || v === 'dark' ? v : 'system'
}

export function setThemePref(t: ThemePref) {
  write(THEME_KEY, t === 'system' ? null : t)
  if (t === 'system') delete document.documentElement.dataset.theme
  else document.documentElement.dataset.theme = t
}

export function getSeasonPref(): SeasonPref {
  const v = read(SEASON_KEY)
  return v === 'spring' || v === 'summer' || v === 'autumn' || v === 'winter' ? v : 'auto'
}

export function setSeasonPref(p: SeasonPref) {
  write(SEASON_KEY, p === 'auto' ? null : p)
  const s = p === 'auto' ? autoSeason() : p
  document.documentElement.dataset.season = s
  window.dispatchEvent(new CustomEvent(SEASON_EVENT, { detail: s }))
}

/**
 * 첫 페인트 전에 <head> 에서 실행하는 인라인 스크립트(깜빡임 방지).
 * 반드시 외부 의존성 없이 자체 완결적이어야 한다.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var d=document.documentElement;var t=localStorage.getItem('${THEME_KEY}');if(t==='light'||t==='dark')d.dataset.theme=t;var s=localStorage.getItem('${SEASON_KEY}');if(!/^(spring|summer|autumn|winter)$/.test(s||'')){var m=new Date().getMonth()+1;s=m>=3&&m<=5?'spring':m>=6&&m<=8?'summer':m>=9&&m<=11?'autumn':'winter'}d.dataset.season=s}catch(e){}})();`
