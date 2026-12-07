// 학생 기능 목록 — 완성도 분류와 기본 공개 여부.
// 'ready' = 지금 무료로 완전히 동작, 'wip' = 미비·보수 필요(기본은 운영자에게만 보임).
// 운영자 화면(/hsk-admin)에서 기능마다 '모두에게 공개 / 운영자만'을 바꾸면 feature_flags 표가 기본값을 덮어쓴다.
// (새 파일: lib/ 기존 로직은 건드리지 않는다)

export type FeatureState = 'ready' | 'wip'
export type FeatureVisibility = 'on' | 'admin'

export interface FeatureDef {
  key: string
  label: string
  /** 이 기능의 화면 경로(앞부분 일치). 숨기면 이 경로들이 '준비 중' 화면으로 바뀌고 메뉴에서 빠진다. */
  routes: string[]
  state: FeatureState
  /** 미비한 이유 / 보수할 점 */
  note?: string
  /** 누구 화면의 기능인지 (기본 학생) */
  audience?: 'student' | 'professor'
}

export const FEATURES: FeatureDef[] = [
  // ── 완전히 동작 ──
  { key: 'hsk-practice', label: 'HSK 문제 (유형별·모의고사)', routes: ['/hsk-practice'], state: 'ready' },
  { key: 'hsk-session', label: '실전 HSK 세션', routes: ['/hsk'], state: 'ready' },
  { key: 'hsk-study', label: '단어 카드 (간격 반복)', routes: ['/hsk-study'], state: 'ready' },
  { key: 'cards', label: '단어 카드 뽑기·도감', routes: ['/cards'], state: 'ready' },
  { key: 'idioms', label: '사자성어 100선', routes: ['/idioms'], state: 'ready' },
  { key: 'trends', label: '신조어', routes: ['/trends'], state: 'ready' },
  { key: 'hotword-practice', label: '신조어 작문 연습', routes: ['/hotword-practice'], state: 'ready' },
  { key: 'grammar', label: '문법 노트', routes: ['/grammar'], state: 'ready' },
  { key: 'hsk-dictionary', label: '단어 사전', routes: ['/hsk-dictionary'], state: 'ready' },
  { key: 'daily-writing', label: '오늘의 작문', routes: ['/daily-writing'], state: 'ready' },
  { key: 'errors', label: '오답 모음·복습', routes: ['/errors'], state: 'ready' },
  { key: 'vocabulary', label: '단어장', routes: ['/vocabulary'], state: 'ready' },
  { key: 'hsk-progress', label: '학습 기록', routes: ['/hsk-progress'], state: 'ready' },
  { key: 'hsk-history', label: '풀이 이력', routes: ['/hsk-history'], state: 'ready' },
  { key: 'assignments', label: '과제', routes: ['/assignments'], state: 'ready' },
  { key: 'handwriting', label: '한자 쓰기', routes: ['/handwriting'], state: 'ready' },
  { key: 'gacha', label: '아바타·의상 뽑기·의상 지도', routes: ['/gacha'], state: 'ready' },
  { key: 'friends', label: '친구 비교', routes: ['/friends'], state: 'ready' },
  { key: 'goals', label: '목표', routes: ['/goals'], state: 'ready' },
  { key: 'data-export', label: '데이터 내보내기', routes: ['/data-export'], state: 'ready' },

  // ── 미비·보수 필요 ──
  { key: 'hsk30', label: 'HSK 3.0 시범 (새 5·6급 단어·시험 구성·쓰기 형식)', routes: ['/hsk30'], state: 'wip', note: '2026-12 새 HSK 대비 시범 화면(단어 3,390개·한국어 뜻·시험 구성·쓰기 형식). 검토 후 공개.' },
  { key: 'error-check', label: '작문 오류 검사 + 교수자·동료 검토', routes: ['/writing-review'], state: 'ready', note: '무료 모드: 규칙 기반 점검(의심) → 교수님·같은 반 친구가 확정·수정·추가(2026-11-17).' },
  { key: 'quick-ask', label: '빠른 질문', routes: ['/quick-ask'], state: 'wip', note: 'AI 키 필요 — 무료 모드에선 안내문만 나와요.' },
  { key: 'translate', label: '번역 비교', routes: ['/translate'], state: 'wip', note: 'AI·번역 API 키 필요.' },
  { key: 'analyze-url', label: '기사 URL 분석', routes: ['/analyze-url'], state: 'wip', note: 'AI 키 필요.' },
  { key: 'graded-reading', label: '맞춤 리딩', routes: ['/graded-reading'], state: 'wip', note: 'AI 키 필요(지문 생성).' },
  { key: 'pronunciation', label: '발음 연습', routes: ['/pronunciation'], state: 'wip', note: '발음 채점이 AI 분석 API에 의존해요.' },
  { key: 'weekly-suggestions', label: '주간 추천', routes: ['/weekly-suggestions'], state: 'wip', note: 'AI 주간 보고서가 만들어지지 않아 늘 비어 있어요.' },
  { key: 'cardnews', label: '주간 카드뉴스', routes: ['/cardnews'], state: 'wip', note: 'AI 생성이라 무료 모드에선 카드뉴스가 없어요.' },
  { key: 'quiz-mistakes', label: '오답 노트(AI 과외 퀴즈)', routes: ['/quiz-mistakes'], state: 'wip', note: 'AI 과외 채팅 퀴즈에서만 쌓여 비어 있어요. 오답 모음(/errors)과도 겹쳐요.' },
  { key: 'error-dex', label: '오류 도감', routes: ['/error-dex'], state: 'wip', note: 'AI 오류 카드가 있어야 채워져요.' },
  { key: 'mistake-feed', label: '실수 피드', routes: ['/mistake-feed'], state: 'wip', note: 'AI 오류 카드 기반이라 비어 있어요.' },
  { key: 'peer-review', label: '동료 평가', routes: ['/peer-review'], state: 'wip', note: '작문 제출(AI 검사) 흐름이 있어야 요청이 생겨요.' },
  { key: 'portfolio', label: '포트폴리오', routes: ['/portfolio'], state: 'wip', note: 'AI 검사한 글로만 만들어져 비어 있어요.' },
  { key: 'progress', label: '오류 통계(진도)', routes: ['/progress'], state: 'wip', note: 'AI 오류 카드 통계 — 학습 기록(/hsk-progress)과 겹쳐요.' },
  { key: 'league', label: '리그', routes: ['/league'], state: 'wip', note: '점수가 AI 검사에서만 쌓여 순위가 비어 있어요.' },
  { key: 'badges', label: '뱃지', routes: ['/badges'], state: 'wip', note: '뱃지를 주는 로직이 연결돼 있지 않아요.' },
  { key: 'quests', label: '퀘스트(반 협동 목표)', routes: ['/quests'], state: 'wip', note: '교수님이 반 목표를 만들어야 보여요.' },
  { key: 'live', label: '실시간 수업', routes: ['/live'], state: 'wip', note: '교수님이 수업을 열 때만 쓸 수 있어요.' },
  { key: 'bookmarks', label: '북마크', routes: ['/bookmarks'], state: 'wip', note: 'AI 오류 카드에서만 북마크할 수 있어요.' },

  // ═════ 교수자 화면 ═════ ('*' 는 경로 한 마디 — 예: /classes/*/assignments)
  // ── 완전히 동작 ──
  { audience: 'professor', key: 'p-classes', label: '수업 관리 (반 만들기·초대 코드·학생 명단)', routes: ['/classes'], state: 'ready' },
  { audience: 'professor', key: 'p-hsk-assign', label: 'HSK 문제 배포·제출 확인', routes: ['/hsk-assign'], state: 'ready' },
  { audience: 'professor', key: 'p-inbox', label: '알림함', routes: ['/inbox'], state: 'ready' },
  { audience: 'professor', key: 'p-writing-review', label: '작문 검토(학생 요청)', routes: ['/writing-review'], state: 'ready' },
  // ── 미비·보수 필요 ──
  { audience: 'professor', key: 'p-assignments', label: '작문 과제', routes: ['/classes/*/assignments'], state: 'wip', note: '학생 제출을 AI가 채점하는 구조라 무료 모드에선 채점이 안 돼요. HSK 문제 배포로 대신 쓰는 중.' },
  { audience: 'professor', key: 'p-rubrics', label: '루브릭', routes: ['/classes/*/rubrics'], state: 'wip', note: '루브릭 평가가 AI에 의존해요.' },
  { audience: 'professor', key: 'p-corpus', label: '수업 자료(RAG 코퍼스) 올리기', routes: ['/classes/*/corpus'], state: 'wip', note: 'AI 교정이 참고하는 자료라 AI 없이는 쓰임이 없어요.' },
  { audience: 'professor', key: 'p-goals', label: '반 협동 목표', routes: ['/classes/*/goals'], state: 'wip', note: 'AI 오류 카드로 진행도를 세서 지금은 안 움직여요(학생 퀘스트도 숨김).' },
  { audience: 'professor', key: 'p-live', label: '실시간 수업', routes: ['/live-class', '/classes/*/live'], state: 'wip', note: '학생 작문의 AI 오류를 실시간으로 모으는 기능이라 무료 모드에선 비어요.' },
  { audience: 'professor', key: 'p-reports', label: '주간 리포트', routes: ['/reports'], state: 'wip', note: 'AI가 매주 만드는 보고서라 생성되지 않아요(내보내기 포함).' },
  { audience: 'professor', key: 'p-marketplace', label: '자료 마켓플레이스', routes: ['/marketplace'], state: 'wip', note: '코퍼스 공유 기능 — 코퍼스가 쓰이지 않아 비어 있어요.' },
  { audience: 'professor', key: 'p-lms', label: 'LMS API 키 · LTI 연동', routes: ['/settings/api-keys', '/settings/lti'], state: 'wip', note: '학교 LMS와 연동할 때만 필요 — 설정 안내가 필요해요.' },
]

export function defaultVisibility(f: FeatureDef): FeatureVisibility {
  return f.state === 'ready' ? 'on' : 'admin'
}

/** 경로가 기능 경로(앞부분)와 맞는지 — '*' 는 한 마디, 쿼리(?)는 무시 */
export function routeMatches(path: string, route: string): boolean {
  const p = path.split(/[?#]/)[0].split('/').filter(Boolean)
  const r = route.split('/').filter(Boolean)
  if (p.length < r.length) return false
  return r.every((seg, i) => seg === '*' || seg === p[i])
}

/** 경로가 숨긴 기능에 속하는지 — 로캘 접두사 없는 경로 기준 */
export function routeHidden(path: string, hiddenRoutes: string[]): boolean {
  return hiddenRoutes.some((r) => routeMatches(path, r))
}
