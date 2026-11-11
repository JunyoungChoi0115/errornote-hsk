"use client";

import { useEffect, useMemo, useState } from "react";
import { useHskData } from "@/lib/hsk-practice/data";
import { useHskProgress } from "@/lib/hsk-practice/use-progress";
import { indexBank } from "@/lib/hsk-practice/assignment";
import { QLABEL_KO } from "@/lib/hsk-practice/constants";
import type { QuizItem } from "@/lib/hsk-practice/types";
import WorksheetSolver from "./WorksheetSolver";
import { GRADUATED, REVIEW_GAPS, gradeReview, isDue, reviewOf } from "@/lib/hsk-practice/review";
import { todayStr } from "@/lib/hsk-practice/progress";

// 오류 탭 — HSK 오답 한곳에 모으기: 문제 탭 · 실전 HSK · 배포 과제 · 교수님께 보낸 풀이의 오답을
// 문항 은행 유형별로 묶고, 유형별(또는 전체)로 다시 풀 수 있게 한다.

type Source = "practice" | "session" | "assignment" | "report";
const SOURCE_LABEL: Record<Source, string> = {
  practice: "문제 탭",
  session: "실전 HSK",
  assignment: "배포 과제",
  report: "보낸 풀이",
};

interface Entry {
  item: QuizItem;
  type: string; // 유형 키(문항 은행 mode) 또는 'etc'
  sources: Set<Source>;
  at: string;
}

interface ApiData {
  mistakes: { id: string; topic: string | null; prompt: string; options: string[]; chosen_index: number; answer_index: number; explanation: string | null; created_at: string }[];
  records: { source: "assignment" | "report"; title: string; at: string; wrong: { id: string; chosen: string | null }[] }[];
}

const strip = (h: string) => h.replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();

export default function HskWrongHub() {
  const { data } = useHskData("questions");
  const { progress, update } = useHskProgress();
  const [api, setApi] = useState<ApiData | null>(null);
  const [solve, setSolve] = useState<{ title: string; items: QuizItem[]; review?: boolean } | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/hsk-practice/wrong", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { mistakes: [], records: [] }))
      .then((j: ApiData) => setApi(j))
      .catch(() => setApi({ mistakes: [], records: [] }));
  }, []);

  const groups = useMemo(() => {
    if (!data || !api) return null;
    const bank = data.questions;
    const idx = indexBank(bank);
    // 실전 HSK 오답(문제 텍스트만 있음) → 문항 은행에서 같은 문제를 찾아 유형을 맞춘다
    const byText = new Map<string, string>();
    idx.forEach((v, id) => byText.set(strip(v.q.q), id));

    const map = new Map<string, Entry>();
    const put = (key: string, item: QuizItem, type: string, src: Source, at: string) => {
      const cur = map.get(key);
      if (cur) {
        cur.sources.add(src);
        if (at > cur.at) cur.at = at;
        return;
      }
      map.set(key, { item, type, sources: new Set([src]), at });
    };
    const fromBank = (id: string): QuizItem | null => {
      const hit = idx.get(id);
      if (!hit) return null;
      const q = hit.q;
      return { id, mode: hit.mode, q: q.q, o: q.o, a: q.a, e: q.e, lv: q.lv, passage: q.passage, audio: q.audio };
    };

    // 1) 문제 탭(진도 저장된 오답)
    Object.entries(progress?.quiz.wrong ?? {}).forEach(([id, w]) => {
      const item: QuizItem = { id, mode: w.mode, q: w.q, o: w.o, a: w.a, e: w.e, passage: w.passage, audio: w.audio };
      put(id, item, w.mode, "practice", w.ts ?? "");
    });
    // 2) 배포 과제 · 보낸 풀이
    api.records.forEach((r) =>
      r.wrong.forEach((x) => {
        const item = fromBank(x.id);
        if (item) put(x.id, item, String(item.mode), r.source, r.at);
      }),
    );
    // 3) 실전 HSK
    api.mistakes.forEach((m) => {
      const bankId = byText.get(strip(m.prompt));
      const item = bankId ? fromBank(bankId) : null;
      if (item) put(bankId!, item, String(item.mode), "session", m.created_at);
      else
        put(
          `qm:${m.id}`,
          { id: `qm:${m.id}`, mode: "read", q: m.prompt, o: m.options, a: m.answer_index, e: m.explanation ?? "" },
          "etc",
          "session",
          m.created_at,
        );
    });

    const byType = new Map<string, Entry[]>();
    map.forEach((e) => byType.set(e.type, [...(byType.get(e.type) ?? []), e]));
    return [...byType.entries()]
      .map(([type, list]) => ({ type, list: list.sort((a, b) => (a.at < b.at ? 1 : -1)) }))
      .sort((a, b) => b.list.length - a.list.length);
  }, [data, api, progress]);

  // 간격 복습 — 오늘 복습할 오답(틀린 다음 날 → 3일 → 7일 → 14일)
  const today = todayStr();
  const all = groups ? groups.flatMap((g) => g.list) : [];
  const recs = all.map((e) => ({ e, r: reviewOf(progress?.review?.[e.item.id], e.at) }));
  const due = recs.filter((x) => isDue(x.r, today)).sort((a, b) => (a.r.due < b.r.due ? -1 : 1));
  const graduated = recs.filter((x) => x.r.s >= GRADUATED).length;
  const upcoming = recs.filter((x) => x.r.s < GRADUATED && x.r.due > today).sort((a, b) => (a.r.due < b.r.due ? -1 : 1))[0];

  const onReviewed = (results: { id: string; ok: boolean }[]) => {
    const byId = new Map(recs.map((x) => [x.e.item.id, x]));
    update((d) => {
      d.review = d.review ?? {};
      results.forEach(({ id, ok }) => {
        const x = byId.get(id);
        if (x) d.review[id] = gradeReview(x.r, ok, today);
      });
    }, { correct: results.filter((r) => r.ok).length });
  };

  if (solve) {
    return <WorksheetSolver items={solve.items} title={solve.title} onBack={() => setSolve(null)} onGraded={solve.review ? onReviewed : undefined} />;
  }
  if (!groups) {
    return <div className="h-24 animate-pulse rounded-xl3 bg-surface" aria-busy="true" aria-label="HSK 오답 불러오는 중" />;
  }

  const total = groups.reduce((t, g) => t + g.list.length, 0);
  const label = (t: string) => (t === "etc" ? "기타(실전 HSK)" : QLABEL_KO[t] ?? t);
  const start = (title: string, entries: Entry[]) => {
    setSolve({ title, items: entries.slice(0, 20).map((e) => e.item) });
    window.scrollTo(0, 0);
  };

  return (
    <section className="hsk-card accent p-4" aria-labelledby="hsk-wrong-title">
      <div className="flex items-baseline gap-2">
        <h2 id="hsk-wrong-title" className="text-base font-bold text-ink">
          📕 HSK 오답 모아보기
        </h2>
        <span className="text-[12px] text-muted">
          {total}문항 · {groups.length}개 유형
        </span>
      </div>
      <p className="mt-0.5 text-[12px] text-bodytx">문제 탭 · 실전 HSK · 배포 과제 · 교수님께 보낸 풀이에서 틀린 문제를 유형별로 모았어요.</p>

      {total > 0 && (
        <div className="mt-3 rounded-xl2 border border-seal/30 bg-surface p-3" aria-label="오늘의 오답 복습">
          <div className="flex flex-wrap items-center gap-2">
            <p className="min-w-0 flex-1 text-[13.5px] font-bold text-ink">
              🔁 오늘 복습할 오답 <span className="text-seal">{due.length}</span>문항
            </p>
            <button
              type="button"
              disabled={!due.length}
              onClick={() => {
                setSolve({ title: "오늘의 오답 복습", items: due.slice(0, 20).map((x) => x.e.item), review: true });
                window.scrollTo(0, 0);
              }}
              className="hsk-btn disabled:opacity-50"
            >
              {due.length ? `복습 시작${due.length > 20 ? " (20문항)" : ""}` : "오늘은 끝!"}
            </button>
          </div>
          <p className="mt-1 text-[11.5px] text-bodytx">
            틀린 문제를 {REVIEW_GAPS.join("·")}일 간격으로 다시 내요. 맞히면 다음 간격으로, 또 틀리면 내일 다시. 4번 연속 맞히면 졸업이에요.
          </p>
          <p className="mt-0.5 text-[11.5px] text-muted">
            졸업 {graduated}문항{upcoming && !due.length ? ` · 다음 복습 ${upcoming.r.due.slice(5).replace("-", "/")}` : ""}
          </p>
        </div>
      )}

      {!total ? (
        <p className="mt-3 text-[13px] text-jade">아직 틀린 HSK 문제가 없어요. 👏</p>
      ) : (
        <>
          <ul className="mt-3 space-y-1.5">
            {groups.map((g) => {
              const srcCount = new Map<Source, number>();
              g.list.forEach((e) => e.sources.forEach((s) => srcCount.set(s, (srcCount.get(s) ?? 0) + 1)));
              const isOpen = open === g.type;
              return (
                <li key={g.type} className="rounded-xl2 border border-hairline bg-raise">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 px-3 py-2">
                    <button
                      type="button"
                      onClick={() => setOpen(isOpen ? null : g.type)}
                      aria-expanded={isOpen}
                      className="min-w-0 flex-1 text-left"
                    >
                      <b className="text-[14px] text-ink">{label(g.type)}</b> <span className="text-[13px] font-semibold text-seal">{g.list.length}</span>
                      <span className="ml-2 text-[11.5px] text-muted">
                        {[...srcCount.entries()].map(([s, n]) => `${SOURCE_LABEL[s]} ${n}`).join(" · ")}
                      </span>
                    </button>
                    <button type="button" onClick={() => start(`오답 다시 풀기 · ${label(g.type)}`, g.list)} className="hsk-chip">
                      다시 풀기
                    </button>
                  </div>
                  {isOpen && (
                    <ul className="space-y-1 border-t border-hairline px-3 py-2">
                      {g.list.slice(0, 15).map((e) => (
                        <li key={e.item.id} className="text-[12.5px] leading-snug">
                          <span lang="zh" className="font-cn-sans text-ink">
                            {strip(e.item.q).slice(0, 60) || "(지문 문항)"}
                          </span>
                          <span className="ml-1 text-muted">
                            → 정답 <b lang="zh" className="text-jade">{strip(e.item.o[e.item.a] ?? "")}</b>
                          </span>
                        </li>
                      ))}
                      {g.list.length > 15 && <li className="text-[11.5px] text-muted">외 {g.list.length - 15}문항</li>}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
          <button
            type="button"
            onClick={() => start("HSK 오답 다시 풀기", groups.flatMap((g) => g.list).sort((a, b) => (a.at < b.at ? 1 : -1)))}
            className="hsk-btn mt-3 w-full"
          >
            최근 오답 {Math.min(20, total)}문항 한 번에 다시 풀기
          </button>
        </>
      )}
    </section>
  );
}
