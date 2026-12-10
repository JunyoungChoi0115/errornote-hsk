// HSK 3.0 시범 문항(questions.json 의 v30: true) 공개 스위치.
// 화면 틀(FeatureGate)이 '/hsk30' 기능이 이 사람에게 보이는지로 켠다 — 운영자 메뉴에서 'HSK 3.0 (시범)'을
// 모두에게 공개하거나, 운영자가 운영자 보기를 켰을 때만 시범 문항이 문제 목록·세션·과제 고르기에 섞인다.
// 서버(과제 배포 API)는 요청마다 따로 판단해 allow30 을 넘긴다 — 여기 값은 브라우저에서만 바뀐다.
import type { Question } from './types'

let on = false

export function setShow30(v: boolean) {
  if (typeof window !== 'undefined') on = v
}

export function show30(): boolean {
  return on
}

/** 시범 문항이면 공개 여부를 따르고, 아니면 늘 통과 */
export function v30Allowed(q: Pick<Question, 'v30'>, allow30: boolean = on): boolean {
  return !q.v30 || allow30
}
