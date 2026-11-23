"use client";

import { useEffect, useState } from "react";

// 수업 과제 제출 여부 — 내가 교수님께 보낸 풀이 중 이 과제 유형 문제가 들어 있고, 과제를 올린 뒤에 보낸 것이 있으면 '제출함'.
type Sent = { id: string; created_at: string; score: number; total: number; modes?: string[] };

let cache: Promise<Sent[]> | null = null;
const load = () =>
  (cache ??= fetch("/api/hsk-practice/reports", { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : {}))
    .then((j: { role?: string; items?: Sent[] }) => (j.role === "student" ? j.items ?? [] : []))
    .catch(() => []));

/** 교수님께 보내기가 끝나면 부른다 — 제출 표시를 다시 읽게 */
export function refreshSubmitStatus() {
  cache = null;
  if (typeof window !== "undefined") window.dispatchEvent(new Event("hsk-submitted"));
}

const fmt = (iso: string) => {
  const d = new Date(new Date(iso).getTime() + 9 * 3600000);
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()} ${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
};

export default function SubmitStatus({ modes, since, tone = "light" }: { modes: string[]; since?: string; tone?: "light" | "onSeal" }) {
  const [items, setItems] = useState<Sent[] | null>(null);
  useEffect(() => {
    let alive = true;
    const run = () => void load().then((x) => alive && setItems(x));
    run();
    window.addEventListener("hsk-submitted", run);
    return () => {
      alive = false;
      window.removeEventListener("hsk-submitted", run);
    };
  }, []);
  if (!items) return null;
  const from = since ? new Date(`${since}T00:00:00+09:00`).getTime() : 0;
  const hit = items.find((r) => new Date(r.created_at).getTime() >= from && (r.modes ?? []).some((m) => modes.includes(m)));
  const base = "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11.5px] font-bold";
  return hit ? (
    <span className={`${base} ${tone === "onSeal" ? "bg-white text-jade-dark" : "bg-jade-soft text-jade-dark"}`}>
      ✅ 제출함 · {fmt(hit.created_at)} ({hit.score}/{hit.total})
    </span>
  ) : (
    <span className={`${base} ${tone === "onSeal" ? "bg-white/90 text-seal" : "bg-surface-2 text-seal"}`} title="풀고 나서 결과 화면의 '교수님께 보내기'를 누르면 제출돼요">
      ⏳ 아직 제출 안 함
    </span>
  );
}
