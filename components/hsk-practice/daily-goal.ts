"use client";

import { kstToday } from "@/lib/hsk-practice/daily-writing";

// 오늘의 목표(무료 학습 기준)용 '오늘 푼 문제 수' — 문제 탭(QuizRunner)은 hsk_progress.daily.q 에 쌓이고,
// 그 밖의 풀이 화면(실전 HSK·온라인 문제지·개념 확인 문제·HSK 과제)은 여기 이 기기 카운터에 더한다.
const KEY = "en-daily-goal-v1";

type Store = Record<string, { q: number }>;

function load(): Store {
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Store) : {};
  } catch {
    return {};
  }
}

export function localQuizToday(): number {
  return load()[kstToday()]?.q ?? 0;
}

export function bumpQuizDone(n: number): void {
  if (!n || n < 0) return;
  try {
    const all = load();
    const d = kstToday();
    all[d] = { q: (all[d]?.q ?? 0) + n };
    // 7일 지난 기록은 정리
    for (const k of Object.keys(all)) if (k < new Date(Date.now() - 8 * 86_400_000).toISOString().slice(0, 10)) delete all[k];
    window.localStorage.setItem(KEY, JSON.stringify(all));
    window.dispatchEvent(new Event("daily-goal"));
  } catch {
    /* 저장 불가 — 무시 */
  }
}
