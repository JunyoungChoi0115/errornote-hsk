// 작문 검토(교수자·동료) 공용 — 클라이언트·서버 모두 쓰는 상수와 타입. (새 파일)

/** 검토자가 고를 오류 유형 — 도감 종 키워드(어순·보어·양사·이합사·把자문…)가 들어가게 */
export const REVIEW_SUBTYPES: { label: string; type: 'grammar' | 'vocab' }[] = [
  { label: '어순', type: 'grammar' },
  { label: '보어', type: 'grammar' },
  { label: '了 용법', type: 'grammar' },
  { label: '把자문', type: 'grammar' },
  { label: '被자문', type: 'grammar' },
  { label: '양사', type: 'grammar' },
  { label: '이합사', type: 'grammar' },
  { label: '是…的 구문', type: 'grammar' },
  { label: '개사·접속사(허사)', type: 'grammar' },
  { label: '정도부사 호응', type: 'grammar' },
  { label: '的/地/得 구분', type: 'grammar' },
  { label: '누락(缺词)', type: 'grammar' },
  { label: '중복(多词)', type: 'grammar' },
  { label: '잘못된 단어(错词)', type: 'vocab' },
  { label: '搭配(연어·호응)', type: 'vocab' },
  { label: '한자 오자', type: 'vocab' },
  { label: '문장부호', type: 'grammar' },
]

export interface ReviewCard {
  id: string
  error_span: string
  error_type: 'vocab' | 'grammar'
  error_subtype: string | null
  correction: string | null
  explanation: string | null
  hsk_level: number | null
  /** 규칙 점검이 찾은 '의심' 카드인지 */
  suspected: boolean
  /** 검토에서 확정·수정·추가된 카드 표시(예: '교수 확인') */
  reviewedBy: string | null
}

export interface ReviewDetail {
  id: string
  status: 'requested' | 'reviewed'
  reviewer_kind: 'professor' | 'peer'
  request_note: string | null
  review_comment: string | null
  reviewed_at: string | null
  created_at: string
  draft: string
  chapter: number
  studentName: string
  reviewerName: string
  className: string | null
  cards: ReviewCard[]
  /** 지금 보는 사람: reviewer = 검토하는 사람, author = 요청한 학생 */
  viewer: 'reviewer' | 'author'
}

export const REVIEW_STEP = '검토'
