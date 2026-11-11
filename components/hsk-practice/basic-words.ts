import type { DictItem } from "@/lib/hsk-practice/types";

/** HSK 1~4급 기초 어휘(사전 데이터가 5·6급 위주라 보충) — public/hsk-practice-data/basic.json */
let basicPromise: Promise<DictItem[]> | null = null;
export function loadBasicWords(): Promise<DictItem[]> {
  if (!basicPromise) {
    basicPromise = fetch("/hsk-practice-data/basic.json?v=2026-11-11")
      .then((r) => (r.ok ? (r.json() as Promise<DictItem[]>) : []))
      .catch(() => []);
  }
  return basicPromise;
}
