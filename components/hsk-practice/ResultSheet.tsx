"use client";

import { Fragment, useState, type ReactNode } from "react";
import { Printer } from "lucide-react";
import { QLABEL, QLABEL_KO, SUB_LABEL } from "@/lib/hsk-practice/constants";
import { escapeHtml, qhtmlFor } from "@/lib/hsk-practice/quiz";
import type { QuizItem } from "@/lib/hsk-practice/types";
import { useWhyWrong } from "./why-wrong";
import { isOpenUi, isRight, normAnswer } from "@/lib/hsk-practice/answer";
import { updateAcceptedLocal } from "@/lib/hsk-practice/data";

// 풀이 결과지 — 학생이 실제로 고른 보기와 정답을 문항마다 표시하고, 유형별 정답률을 앞에 요약한다.
// 학생(문제 탭에서 푼 뒤)·교수(받은 풀이·과제 제출 확인)가 함께 쓰고, 인쇄 → "PDF로 저장" 으로 내려받는다.
// 인쇄 영역은 .hsk-print-root(글자색을 검정으로 고정)라서 정오 색은 인라인 style 로 준다.

export interface ResultRow {
  item: QuizItem;
  chosen: string | null;
}

const RED = "#c0392b";
const GREEN = "#1e8449";

/** 유형 키(mode 또는 mode:sub) → 이름 */
export function typeLabel(k: string): string {
  const [m, sub] = k.split(":");
  const base = QLABEL_KO[m] ?? QLABEL[m] ?? m;
  return sub ? `${base} · ${SUB_LABEL[sub] ?? sub}` : base;
}

export function typeSummary(rows: ResultRow[]) {
  const m = new Map<string, { n: number; ok: number }>();
  rows.forEach((r) => {
    // 보어 종합처럼 세부 유형이 있으면 세부 유형별로 나눠 센다
    const k = r.item.sub ? `${r.item.mode}:${r.item.sub}` : String(r.item.mode);
    const cur = m.get(k) ?? { n: 0, ok: 0 };
    cur.n++;
    if (isRight(r.item, r.chosen)) cur.ok++;
    m.set(k, cur);
  });
  return [...m.entries()].map(([mode, v]) => ({ mode, ...v, pct: Math.round((v.ok / v.n) * 100) }));
}

export default function ResultSheet({
  title,
  meta,
  rows: rows0,
  onBack,
  backLabel = "← 돌아가기",
  actions,
  canAccept = false,
  onRegraded,
}: {
  title: string;
  /** 머리말 줄(이름·반·날짜 등) */
  meta: string[];
  rows: ResultRow[];
  onBack: () => void;
  backLabel?: string;
  /** 인쇄 버튼 옆에 붙일 버튼(예: 교수님께 보내기) */
  actions?: ReactNode;
  /** 교수: 직접 쓰기·배열 문항에서 학생 답을 '정답으로 인정'할 수 있게 */
  canAccept?: boolean;
  /** 인정·취소 뒤 저장된 점수가 다시 매겨졌을 때(목록 새로 고침용) */
  onRegraded?: () => void;
}) {
  const whyWrong = useWhyWrong();
  // 이 화면에서 방금 인정한 답(문항ID → 답들) — 점수·정오 표시에 바로 반영
  const [extra, setExtra] = useState<Record<string, string[]>>({});
  const [busyQ, setBusyQ] = useState<string | null>(null);
  const [acceptMsg, setAcceptMsg] = useState<string | null>(null);
  const rows: ResultRow[] = rows0.map((r) =>
    extra[r.item.id]?.length ? { ...r, item: { ...r.item, acc: [...(r.item.acc ?? []), ...extra[r.item.id]] } } : r,
  );
  const accept = async (qid: string, answer: string, on: boolean) => {
    setBusyQ(qid);
    setAcceptMsg(null);
    try {
      const r = await fetch("/api/hsk-practice/answer-overrides", {
        method: on ? "POST" : "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ qid, answer }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "저장하지 못했어요.");
      setExtra((m) => {
        const cur = (m[qid] ?? []).filter((x) => x !== answer);
        return { ...m, [qid]: on ? [...cur, answer] : cur };
      });
      await updateAcceptedLocal(qid, answer, on);
      setAcceptMsg(
        on
          ? `「${answer}」를 정답으로 인정했어요. 앞으로 모든 학생 채점에 반영되고, 이미 제출된 풀이 ${j.regraded ?? 0}건도 다시 채점했어요.`
          : `「${answer}」 인정을 취소했어요. 제출된 풀이 ${j.regraded ?? 0}건을 다시 채점했어요.`,
      );
      onRegraded?.();
    } catch (e) {
      setAcceptMsg((e as Error).message);
    } finally {
      setBusyQ(null);
    }
  };
  const score = rows.filter((r) => isRight(r.item, r.chosen)).length;
  const summary = typeSummary(rows);

  return (
    <div>
      <div className="hsk-no-print mb-3 space-y-2">
        <button type="button" onClick={onBack} className="rounded-lg border border-line2 bg-raise px-2.5 py-1 text-[12px] font-semibold text-bodytx hover:text-ink">
          {backLabel}
        </button>
        <div className="grid gap-2 sm:grid-cols-2">
          <button type="button" onClick={() => window.print()} className="hsk-btn inline-flex w-full items-center justify-center gap-2">
            <Printer size={17} aria-hidden /> PDF로 저장 · 인쇄
          </button>
          {actions}
        </div>
        <p className="text-[12px] leading-relaxed text-muted">
          인쇄 창이 열리면 대상을 <b>PDF로 저장</b>으로 고르세요. ● 표시가 고른 답, ✓ 표시가 정답이에요.
        </p>
        {canAccept && (
          <p className="text-[12px] leading-relaxed text-muted">
            직접 쓰기·어순 배열 문항에서 학생 답이 맞는데 오답 처리됐다면 문항 아래 <b>이 답도 정답으로 인정</b>을 누르세요.
          </p>
        )}
        {acceptMsg && <p className="rounded-lg bg-jade/10 px-3 py-2 text-[12.5px] font-semibold text-jade">{acceptMsg}</p>}
      </div>

      <article className="hsk-print-root rounded-xl2 border border-hairline p-5 shadow-hsk">
        <header className="border-b-2 border-[#111] pb-3">
          <p className="text-[11px] tracking-[0.2em] text-[#555]">errornote · HSK 풀이 결과지</p>
          <h1 className="mt-1 font-serif text-[21px] font-semibold">{title}</h1>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[12px]">
            {meta.map((m) => (
              <span key={m}>{m}</span>
            ))}
            <span>
              점수 <b>{score}</b> / {rows.length}
            </span>
          </div>
        </header>

        <section className="hsk-print-avoid mt-3">
          <p className="text-[12px] font-bold">유형별 정답률</p>
          <table className="mt-1 w-full text-left text-[12px]">
            <thead>
              <tr className="border-b border-[#bbb]">
                <th className="py-1 font-semibold">유형</th>
                <th className="py-1 font-semibold">맞힘</th>
                <th className="py-1 font-semibold">정답률</th>
              </tr>
            </thead>
            <tbody>
              {summary.map((s) => (
                <tr key={s.mode} className="border-b border-[#eee]">
                  <td className="py-1">{typeLabel(s.mode)}</td>
                  <td className="py-1 tabular-nums">
                    {s.ok}/{s.n}
                  </td>
                  <td className="py-1 font-semibold tabular-nums" style={{ color: s.pct < 60 ? RED : GREEN }}>
                    {s.pct}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <ol className="mt-4 space-y-4">
          {rows.map(({ item: it, chosen }, i) => {
            const right = it.o[it.a];
            const ok = isRight(it, chosen);
            const showPassage = it.passage && it.passage !== rows[i - 1]?.item.passage;
            return (
              <Fragment key={`${it.id}-${i}`}>
                {showPassage && (
                  <li className="hsk-print-avoid list-none rounded-md border border-[#bbb] p-3">
                    <p className="mb-1 text-[11px] font-bold text-[#555]">[지문]</p>
                    <div className="font-cn-sans text-[13.5px] leading-[1.85]" dangerouslySetInnerHTML={{ __html: it.passage! }} />
                  </li>
                )}
                <li className="hsk-print-avoid list-none border-b border-[#eee] pb-3">
                  <p className="text-[11px] font-semibold">
                    {i + 1}. {QLABEL[it.mode] ?? ""}
                    {it.lv ? ` · HSK ${it.lv}급` : ""}{" "}
                    <b style={{ color: ok ? GREEN : RED }}>{chosen === null ? "· 무응답" : ok ? "· 정답 ✓" : "· 오답 ✗"}</b>
                  </p>
                  <div
                    className="hsk-rich mt-0.5 font-cn-sans text-[14px] leading-[1.8]"
                    dangerouslySetInnerHTML={{ __html: qhtmlFor(it, escapeHtml) }}
                  />
                  {isOpenUi(it) ? (
                    <div className="mt-1.5 space-y-0.5 font-cn-sans text-[13.5px]">
                      {it.ui === "arrange" && it.tk && <p className="text-[12px] text-[#555]">낱말: {it.tk.join(" / ")}</p>}
                      <p style={{ color: ok ? GREEN : RED, fontWeight: 700 }}>● 쓴 답: {chosen || "(무응답)"}</p>
                      {!ok && <p style={{ color: GREEN, fontWeight: 700 }}>✓ 정답: {right}</p>}
                      {canAccept && chosen && normAnswer(chosen) && (
                        <div className="hsk-no-print pt-1 font-sans">
                          {!ok ? (
                            <button
                              type="button"
                              disabled={busyQ === it.id}
                              onClick={() => void accept(it.id, chosen.trim(), true)}
                              className="hsk-chip !text-jade disabled:opacity-50"
                            >
                              ✓ 이 답도 정답으로 인정
                            </button>
                          ) : extra[it.id]?.includes(chosen.trim()) ? (
                            <button
                              type="button"
                              disabled={busyQ === it.id}
                              onClick={() => void accept(it.id, chosen.trim(), false)}
                              className="hsk-chip !text-seal disabled:opacity-50"
                            >
                              인정 취소
                            </button>
                          ) : null}
                        </div>
                      )}
                    </div>
                  ) : (
                  <ul className="mt-1.5 grid gap-x-6 gap-y-1 sm:grid-cols-2">
                    {it.o.map((op, k) => {
                      const isPick = chosen === op;
                      const isRight = k === it.a;
                      return (
                        <li
                          key={k}
                          className="rounded px-1.5 py-0.5 font-cn-sans text-[13.5px]"
                          style={
                            isPick && !isRight
                              ? { color: RED, fontWeight: 700, textDecoration: "line-through" }
                              : isRight
                                ? { color: GREEN, fontWeight: 700 }
                                : undefined
                          }
                        >
                          {"ABCD"[k]}. {op}
                          {isPick && <span style={{ color: isRight ? GREEN : RED }}> ● 고른 답</span>}
                          {isRight && <span style={{ color: GREEN }}> ✓ 정답</span>}
                        </li>
                      );
                    })}
                  </ul>
                  )}
                  {!ok && chosen !== null && !isOpenUi(it) && whyWrong(it.o[it.a], chosen) && (
                    <p className="mt-1 text-[12px] leading-relaxed" style={{ color: RED }}>
                      고른 답이 틀린 이유: {whyWrong(it.o[it.a], chosen)}
                    </p>
                  )}
                  {it.e && <p className="mt-1 text-[12px] leading-relaxed text-[#333]">해설: {it.e}</p>}
                </li>
              </Fragment>
            );
          })}
        </ol>
      </article>
    </div>
  );
}
