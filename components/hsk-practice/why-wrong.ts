"use client";

import { useEffect, useState } from "react";

// 오답 이유 — 고른 보기가 왜 틀렸는지 한 줄 설명(public/hsk-practice-data/why.json).
// why.json: { 문항id: { c: 정답 보기, w: { 오답 보기: 이유 } } } — 보기 순서가 섞여도 '정답+고른 보기' 글자로 찾는다.
// 수동 작성분(把·被자문) + 해설에서 그 보기를 다룬 부분 + 사전 뜻 + 규칙 문법 점검 + 어순 비교로 만들었다.

const strip = (s: string) => s.replace(/<[^>]+>/g, "").trim();
const key = (c: string, w: string) => `${strip(c)}\u0001${strip(w)}`;

let p: Promise<Map<string, string>> | null = null;
function load(): Promise<Map<string, string>> {
  if (!p) {
    p = fetch("/hsk-practice-data/why.json?v=2026-11-11")
      .then((r) => (r.ok ? r.json() : {}))
      .then((j: Record<string, { c: string; w: Record<string, string> }>) => {
        const m = new Map<string, string>();
        for (const v of Object.values(j)) for (const [o, why] of Object.entries(v.w)) m.set(key(v.c, o), why);
        return m;
      })
      .catch(() => new Map<string, string>());
  }
  return p;
}

/** (정답 보기, 고른 보기) → 오답 이유. 맞혔거나 이유가 없으면 null */
export function useWhyWrong(): (correct: string | undefined, chosen: string | null | undefined) => string | null {
  const [m, setM] = useState<Map<string, string> | null>(null);
  useEffect(() => {
    let alive = true;
    void load().then((x) => alive && setM(x));
    return () => {
      alive = false;
    };
  }, []);
  return (correct, chosen) => {
    if (!m || !correct || !chosen || strip(correct) === strip(chosen)) return null;
    return m.get(key(correct, chosen)) ?? null;
  };
}
