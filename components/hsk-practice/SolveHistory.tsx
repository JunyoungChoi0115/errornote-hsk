"use client";

import { useEffect, useMemo, useState } from "react";
import { useHskData } from "@/lib/hsk-practice/data";
import { resolveItems } from "@/lib/hsk-practice/assignment";
import ResultSheet, { typeLabel, typeSummary } from "./ResultSheet";
import { LoadState, Notice, PageHead } from "./ui";

// 풀이 이력 — 내가 교수님께 보낸 풀이와 제출한 배포 과제를 날짜순으로 보고,
// 눌러서 문항마다 내가 고른 답·정답(결과지)과 유형별 정답률을 다시 본다.

interface Item {
  key: string;
  source: "report" | "assignment";
  title: string;
  score: number;
  total: number;
  at: string;
  answers: { id: string; chosen: string | null; correct: boolean }[];
}

const fmt = (iso: string) => new Date(iso).toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });

export default function SolveHistory() {
  const { data, error } = useHskData("questions");
  const [items, setItems] = useState<Item[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [open, setOpen] = useState<Item | null>(null);

  useEffect(() => {
    fetch("/api/hsk-practice/history", { cache: "no-store" })
      .then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || `불러오지 못했어요 (응답 ${r.status})`);
        setItems(j.items as Item[]);
      })
      .catch((e: Error) => setErr(e.message));
  }, []);

  const rows = useMemo(() => {
    if (!open || !data) return [];
    const chosen = new Map(open.answers.map((a) => [a.id, a.chosen] as const));
    return resolveItems(data.questions, open.answers.map((a) => a.id)).map((item) => ({ item, chosen: chosen.get(item.id) ?? null }));
  }, [open, data]);

  if (err) return <LoadState error={err} />;
  if (!items || !data) return <LoadState error={error} />;

  if (open) {
    const sum = typeSummary(rows).sort((a, b) => a.pct - b.pct);
    const weak = sum.filter((s) => s.pct < 70);
    const pct = Math.round((open.score / Math.max(1, open.total)) * 100);
    return (
      <div className="space-y-3">
        <section className="hsk-no-print rounded-xl2 border border-hairline bg-surface p-4" aria-label="풀이 분석">
          <p className="text-[14px] font-bold text-ink">
            📊 유형 분석 <span className="font-normal text-muted">정답률 {pct}% ({open.score}/{open.total})</span>
          </p>
          {weak.length ? (
            <ul className="mt-2 space-y-0.5 text-[12.5px] text-ink">
              {weak.slice(0, 4).map((s) => (
                <li key={s.mode}>
                  {typeLabel(s.mode)} <b className="tabular-nums">{s.pct}%</b> <span className="text-muted">({s.ok}/{s.n})</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-[12.5px] text-bodytx">70% 아래인 유형이 없어요.</p>
          )}
        </section>
        <ResultSheet
          title={open.title}
          meta={[open.source === "assignment" ? "배포 과제 제출" : "교수님께 보낸 풀이", `푼 날: ${fmt(open.at)}`]}
          rows={rows}
          onBack={() => setOpen(null)}
          backLabel="← 풀이 이력"
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHead eyebrow="내 기록" title="풀이 이력" sub="교수님께 보낸 풀이와 제출한 과제예요. 눌러서 내가 고른 답과 정답을 다시 볼 수 있어요." />
      {items.length === 0 ? (
        <Notice>아직 보낸 풀이가 없어요. 문제 탭에서 풀고 &lsquo;교수님께 보내기&rsquo;를 하면 여기에 쌓여요.</Notice>
      ) : (
        <ul className="space-y-2">
          {items.map((it) => {
            const pct = Math.round((it.score / Math.max(1, it.total)) * 100);
            return (
              <li key={it.key}>
                <button
                  type="button"
                  onClick={() => setOpen(it)}
                  className="flex w-full items-center gap-3 rounded-xl2 border border-hairline bg-surface p-3 text-left hover:border-seal"
                >
                  <span className="min-w-0 flex-1">
                    <b className="block truncate text-[14px] text-ink">{it.title}</b>
                    <span className="text-[12px] text-muted">
                      {fmt(it.at)} · {it.source === "assignment" ? "배포 과제" : "보낸 풀이"}
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    <b className={`text-[16px] tabular-nums ${pct >= 70 ? "text-jade-dark" : "text-seal"}`}>{pct}%</b>
                    <span className="block text-[11.5px] tabular-nums text-muted">
                      {it.score}/{it.total}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
