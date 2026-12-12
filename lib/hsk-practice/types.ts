// HSK 연습(옛 hskpractice100 사이트에서 옮긴 기능) 타입.
// 데이터 파일: public/hsk-practice-data/*.json

/** 단어(플래시카드 대상) — h 한자 / p 병음 / pos 품사 / k 뜻 / ex 예문 / ep 예문 병음 / ek 예문 뜻 / lv 급수 / th 주제 */
export interface VocabItem {
  h: string
  p: string
  pos?: string
  k: string
  ex?: string
  ep?: string
  ek?: string
  lv: number
  th?: string
  note?: string
}

/** 사전 전용 단어(예문 없음) */
export interface DictItem {
  h: string
  p: string
  pos?: string
  k: string
  lv: number
}

export interface DialogueLine {
  a: string
  z: string
  p: string
  k: string
}

/** 신조어·유행어 */
export interface TrendItem {
  h: string
  p: string
  pos?: string
  k: string
  /** HTML(<b> 강조 포함) — 데이터 작성자가 넣은 정적 문자열 */
  note?: string
  cat?: string
  d?: DialogueLine[]
  ex?: { z: string; p: string; k: string }
  badge?: string
  year?: string | number
  genre?: string
  /** 쓰임 조사(2026-11): 어느 자리까지 — chat 채팅만 / talk 대화 OK / formal 기사·공식 OK */
  reg?: 'chat' | 'talk' | 'formal'
  /** 뉘앙스 — pos 긍정 / neu 중립 / self 자조 / sat 풍자 / neg 비하 */
  tone?: 'pos' | 'neu' | 'self' | 'sat' | 'neg'
  /** 쓰면 안 되는 상황(한 줄) */
  avoid?: string
  /** 앞뒤에 자주 붙는 말 */
  combo?: string[]
  /** 추가 예문(중국어) */
  more?: string[]
  /** 조사 출처 */
  src?: string
}

export interface IdiomItem {
  h: string
  p: string
  k: string
  note: string
  cat: string
  ex?: { z: string; p: string; k: string }[]
}

export interface GlossData {
  gloss: Record<string, { p: string; k: string }>
  extra: Record<string, string>
}

export interface GrammarArticle {
  eyebrow: string
  title: string
  /** 정적 HTML(데이터 작성자가 쓴 강의 노트) */
  html: string
}

export type QuizMode =
  | 'listen' | 'read' | 'fill' | 'cloze' | 'bing' | 'order' | 'build'
  | 'liang' | 'qpass' | 'gaishu' | 'buyu' | 'qtrans'
  | 'pandan' | 'cunxian'
  | 'yiwen' | 'xingrong' | 'chongdie' | 'lihe' | 'bei' | 'ba'
  | 'buyu6' | 'liandong' | 'zhuwei' | 'jianyu' | 'final'

export type WordbookQuizMode = 'wbmean' | 'wbword' | 'wbfill'

/** exam = 기출 원문, original = 오리지널 창작, class = 수업 자료 변형, unmarked = 출처 표시 없음 */
export type QuestionKind = 'exam' | 'original' | 'class' | 'unmarked'

export interface Question {
  id: string
  /** 문제 문장(일부 유형은 정적 HTML 포함: <span class="blank">, <br>, <b>) */
  q: string
  o: string[]
  a: number
  e: string
  lv: number
  src?: string
  orig?: boolean
  kind: QuestionKind
  passage?: string
  audio?: string
  /** 보기 순서를 매번 섞는 유형 */
  shuffle?: boolean
  /** 종합 유형(보어 종합 등) 안의 세부 유형 — 결과지·분석에서 따로 집계 */
  sub?: string
  /** 푸는 방식: ox=맞다/틀리다, type=직접 쓰기, arrange=낱말 배열 (없으면 보기 고르기) */
  ui?: 'ox' | 'type' | 'arrange'
  /** arrange 의 낱말 조각 */
  tk?: string[]
  /** type·arrange 에서 정답으로 인정하는 다른 답 */
  acc?: string[]
  /** HSK 3.0 시범 문항 — 운영자 메뉴에서 'HSK 3.0 (시범)'을 공개해야 보인다(lib/hsk-practice/v30.ts) */
  v30?: boolean
}

export type QuestionBank = Record<QuizMode, Question[]>

/** 화면에서 실제로 푸는 문항 */
export interface QuizItem {
  id: string
  mode: QuizMode | WordbookQuizMode
  q: string
  /** 따로 만든 문제 HTML(단어장 퀴즈) */
  qhtml?: string
  o: string[]
  a: number
  e: string
  lv?: number
  src?: string
  /** 문항 출처 종류(기출 등) — 3.0 파트 표시에서 '2.0 기출' 구분용 */
  kind?: QuestionKind
  orig?: boolean
  passage?: string
  audio?: string
  review?: boolean
  /** 단어장 퀴즈 문항이면 해당 단어 */
  wordbookWord?: string
  /** 종합 유형 안의 세부 유형 */
  sub?: string
  ui?: 'ox' | 'type' | 'arrange'
  tk?: string[]
  acc?: string[]
}

/* ── 사용자 진도(hsk_progress.data) ── */

export interface SrsCard {
  state: 'new' | 'learning' | 'review'
  ease: number
  interval: number
  reps: number
  due?: number
  last?: number
  lapses?: number
  introduced?: string
  suspended?: boolean
}

export interface DayRecord {
  /** 새 단어 */
  n: number
  /** 복습 */
  r: number
  /** 푼 문제 */
  q?: number
  /** 맞힌 문제 */
  qc?: number
}

export interface WrongRecord {
  mode: QuizMode
  n: number
  ts: string
  q: string
  o: string[]
  a: number
  e: string
  src?: string
  passage?: string
  audio?: string
  orig?: 1
  ui?: 'ox' | 'type' | 'arrange'
  tk?: string[]
  acc?: string[]
}

export interface HskProgress {
  cards: Record<string, SrsCard>
  daily: Record<string, DayRecord>
  trendSeen: Record<string, 1>
  quiz: {
    stats: Record<string, { seen: number; correct: number }>
    wrong: Record<string, WrongRecord>
    done: Record<string, { d: string; ok: boolean }>
  }
  /** 오답 간격 복습 상태(lib/hsk-practice/review.ts) */
  review: Record<string, { s: number; due: string }>
  /** HSK 3.0 새 5·6급 단어 카드(간격 반복) — 기존 단어 카드(cards)와 따로 센다. 키는 낱말 */
  cards30?: Record<string, SrsCard>
  /** '시험 전 꼭 볼 단어'에서 외웠다고 표시한 것 — 키 '묶음:낱말', 값 표시한 날 */
  focus30?: Record<string, string>
  settings: {
    newPerDay: number
    friendOn?: boolean
    nick?: string
  }
}

/** errornote 단어장(vocabulary 테이블) 행 — HSK 화면에서 쓰는 최소 형태 */
export interface WordbookEntry {
  id: string
  chinese: string
  pinyin: string | null
  korean: string | null
  review_count: number
}
