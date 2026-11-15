// 정답 판정 — 4지선다 외 유형(직접 쓰기 type · 어순 배열 arrange)은 문장부호·공백을 무시하고
// 정답(o[a]) 또는 허용 답(acc) 중 하나와 같으면 정답. 서버 채점·결과지·문제지가 함께 쓴다.

export interface AnswerSpec {
  o: string[]
  a: number
  ui?: 'ox' | 'type' | 'arrange'
  acc?: string[]
}

export const normAnswer = (s: string) => s.replace(/[\s，。！？、,.!?；;：:“”"'‘’（）()…—\-·]/g, '').toLowerCase()

export function isRight(it: AnswerSpec, chosen: string | null | undefined): boolean {
  if (chosen == null || chosen === '') return false
  const right = it.o[it.a]
  if (chosen === right) return true
  if (it.ui === 'type' || it.ui === 'arrange') {
    const c = normAnswer(chosen)
    const ok = [right, ...(it.acc ?? [])].map(normAnswer)
    if (ok.includes(c)) return true
    // 직접 쓰기: 문장 끝 '了'를 덧붙인 답(看了三遍了)은 문법상 맞으므로 정답으로 본다
    if (it.ui === 'type' && c.length > 1 && c.endsWith('了') && ok.some((x) => x === c.slice(0, -1) && !x.endsWith('了'))) return true
    return false
  }
  return false
}

/** 쓰기·배열처럼 보기를 고르지 않는 유형인지 */
export const isOpenUi = (it: { ui?: string }) => it.ui === 'type' || it.ui === 'arrange'
