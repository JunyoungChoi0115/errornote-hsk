// 무료 모드 작문 점검 — AI 대신 규칙 기반 문법 점검(lib/hsk-practice/grammar-check)으로
// AI 분석과 같은 모양(AnalysisResponse)을 만든다. 오류 카드·도감·리그 흐름을 그대로 쓰기 위해서.
// 규칙에 걸리지 않는 오류는 못 잡으므로 결과는 '의심'이고, 교수자·동료 검토로 확정한다.
// (새 파일: lib/ 기존 로직은 건드리지 않는다)
import { checkGrammar } from '@/lib/hsk-practice/grammar-check'
import type { AnalysisError, AnalysisResponse, ErrorType } from '@/types'

/** 규칙 → 오류 유형 이름(도감 종 키워드가 들어가게) · 대략적인 HSK 급수 · 어휘/문법 */
const RULE_META: Record<string, { subtype: string; hsk: number; type?: ErrorType }> = {
  'bi-degree': { subtype: '比 비교문 정도부사', hsk: 3 },
  'yuelaiyue-degree': { subtype: '정도부사 호응', hsk: 3 },
  'you-you-hen': { subtype: '정도부사 호응', hsk: 3 },
  'double-degree': { subtype: '정도부사 호응', hsk: 2 },
  'shi-adj': { subtype: '형용사술어문 是', hsk: 1 },
  'tai-le': { subtype: '太…了 호응', hsk: 1 },
  'yidian-youdian': { subtype: '一点儿/有点儿 어순', hsk: 2 },
  'ba-neg': { subtype: '把자문', hsk: 3 },
  'ba-bare': { subtype: '把자문', hsk: 3 },
  'bei-neg': { subtype: '被자문', hsk: 4 },
  'bei-bare': { subtype: '被자문', hsk: 4 },
  'lihe-object': { subtype: '이합사', hsk: 3 },
  'biye-school': { subtype: '이합사', hsk: 3 },
  'duration-before-verb': { subtype: '시량보어 어순', hsk: 3 },
  'times-before-verb': { subtype: '동량보어 어순', hsk: 3 },
  'time-after-verb': { subtype: '시간어 어순', hsk: 2 },
  'place-after-verb': { subtype: '장소어 어순', hsk: 2 },
  'adverb-before-subject': { subtype: '부사 어순', hsk: 3 },
  'yi-jiu-order': { subtype: '一…就… 어순', hsk: 3 },
  'de-adverbial': { subtype: '的/地/得 구분', hsk: 3 },
  'de-complement': { subtype: '정도보어 得', hsk: 2 },
  'de-object': { subtype: '정도보어 어순', hsk: 3 },
  'guo-neg': { subtype: '过 부정', hsk: 2 },
  'mei-le': { subtype: '了 용법', hsk: 2 },
  'liang-missing': { subtype: '양사', hsk: 1 },
  'er-liang': { subtype: '양사(二/两)', hsk: 2 },
  'cunxian-zai': { subtype: '존현문', hsk: 4 },
  'suiran-pair': { subtype: '접속사 호응', hsk: 3 },
  'budan-pair': { subtype: '접속사 호응', hsk: 4 },
  'chule-pair': { subtype: '접속사 호응', hsk: 3 },
  dangzuo: { subtype: '어휘 선택', hsk: 5, type: 'vocab' },
  'he-clause': { subtype: '접속사 和', hsk: 2 },
  punct: { subtype: '문장부호', hsk: 1 },
  'pian-hua': { subtype: '양사', hsk: 4 },
  'ko-in-zh': { subtype: '어휘 선택', hsk: 1, type: 'vocab' },
  'en-in-zh': { subtype: '어휘 선택', hsk: 1, type: 'vocab' },
  'xiang-zhihou': { subtype: '표현 자연스러움', hsk: 4, type: 'vocab' },
  'yuanlai-shi': { subtype: '原来 용법', hsk: 4 },
  'yiwei-opinion': { subtype: '以为/觉得 구분', hsk: 3, type: 'vocab' },
  'shi-hen-adj': { subtype: '형용사술어문 是', hsk: 1 },
  'lihe-name': { subtype: '이합사', hsk: 3 },
  'bu-past': { subtype: '不/没 구분', hsk: 1 },
  'mei-future': { subtype: '不/没 구분', hsk: 1 },
  'qing-youdian': { subtype: '一点儿/有点儿 어순', hsk: 2 },
  'zai-past': { subtype: '再/又 구분', hsk: 3 },
  'you-future': { subtype: '再/又 구분', hsk: 3 },
  'liang-tiao-wenti': { subtype: '양사', hsk: 2 },
  'liang-ge-dianying': { subtype: '양사', hsk: 2 },
  'zai-qu': { subtype: '在 전치사', hsk: 1 },
  'zai-target': { subtype: '개사 给/对/向', hsk: 2 },
  'le-times': { subtype: '了/过 구분', hsk: 2 },
}

/** 규칙 점검으로 만든 카드인지 표시(cot_reasoning 첫 단계) — 검토 화면이 '의심/확정'을 구분할 때 쓴다 */
export const RULE_STEP = '점검 방식'
export const RULE_STEP_TEXT = '규칙 기반 자동 점검(의심) — 교수자·동료 검토로 확정해요'

export function ruleAnalyze(draftText: string): AnalysisResponse {
  const hits = checkGrammar(draftText)
  // 표시용 <ERR> 태그는 겹치지 않게 앞에서부터
  const placed: { start: number; end: number; id: number }[] = []
  const errors: AnalysisError[] = []
  hits.forEach((h, i) => {
    const id = i + 1
    const meta = RULE_META[h.rule.id] ?? { subtype: h.rule.title, hsk: 3 }
    errors.push({
      id,
      error_span: h.text,
      error_type: meta.type ?? 'grammar',
      error_subtype: meta.subtype,
      correction: `예) ${h.rule.fix}`,
      explanation: `${h.rule.title} — ${h.rule.why}${h.rule.level === 'tip' ? ' (자연스럽지 않을 수 있어요)' : ''}`,
      cot_reasoning: [
        { step: RULE_STEP, content: RULE_STEP_TEXT },
        { step: '규칙', content: h.rule.title },
      ],
      similar_example: h.rule.fix,
      hsk_level: meta.hsk,
    })
    const start = draftText.indexOf(h.text, Math.max(0, h.index - 2))
    const s = start >= 0 ? start : draftText.indexOf(h.text)
    if (s >= 0 && !placed.some((p) => s < p.end && s + h.text.length > p.start)) {
      placed.push({ start: s, end: s + h.text.length, id })
    }
  })
  placed.sort((a, b) => a.start - b.start)
  let annotated = ''
  let cur = 0
  for (const p of placed) {
    annotated += draftText.slice(cur, p.start) + `<ERR id=${p.id}>` + draftText.slice(p.start, p.end) + '</ERR>'
    cur = p.end
  }
  annotated += draftText.slice(cur)

  const strong = hits.filter((h) => h.rule.level === 'error').length
  return {
    error_count: errors.length,
    annotated_text: annotated,
    errors,
    overall_feedback: errors.length
      ? `규칙 점검으로 ${errors.length}곳이 의심돼요${strong ? `(그중 ${strong}곳은 거의 확실한 오류)` : ''}. 규칙에 없는 오류는 잡지 못하니, 교수님이나 친구에게 검토를 요청해 확정해 보세요.`
      : '규칙 점검에서는 걸린 곳이 없어요. 다만 규칙에 없는 오류는 잡지 못하니, 교수님이나 친구에게 검토를 요청해 보세요.',
  }
}
