"use client";

import { Fragment } from "react";
import { Printer } from "lucide-react";
import { QLABEL } from "@/lib/hsk-practice/constants";
import { escapeHtml, qhtmlFor } from "@/lib/hsk-practice/quiz";
import type { QuizItem } from "@/lib/hsk-practice/types";

// PDF 문제지 — 고른 문항을 인쇄용 시험지로 보여주고, 브라우저 인쇄(→ "PDF로 저장")로 내려받는다.
// 1쪽~: 문제(같은 지문 문항은 지문 1번만), 마지막 쪽: 정답·해설.
// 인쇄 시에는 이 영역만 보이도록 app/hsk-theme.css 의 @media print 규칙(.hsk-print-root)을 쓴다.

interface Props {
  items: QuizItem[];
  levelLabel: string;
  typeLabels: string[];
  onBack: () => void;
  onReshuffle: () => void;
  /** 교수 배포 세트 등: 제목 바꾸기 / "다시 뽑기" 숨기기 */
  title?: string;
  hideReshuffle?: boolean;
  backLabel?: string;
}

export default function PrintSheet({ items, levelLabel, typeLabels, onBack, onReshuffle, title, hideReshuffle, backLabel = "← 문제 화면으로" }: Props) {
  const today = new Date();
  const dateStr = `${today.getFullYear()}.${String(today.getMonth() + 1).padStart(2, "0")}.${String(today.getDate()).padStart(2, "0")}`;

  return (
    <div>
      <div className="hsk-no-print mb-3 space-y-2">
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={onBack} className="rounded-lg border border-line2 bg-raise px-2.5 py-1 text-[12px] font-semibold text-bodytx hover:text-ink">
            {backLabel}
          </button>
          {!hideReshuffle && (
            <button type="button" onClick={onReshuffle} className="rounded-lg border border-line2 bg-raise px-2.5 py-1 text-[12px] font-semibold text-bodytx hover:text-ink">
              다른 문제로 다시 뽑기
            </button>
          )}
        </div>
        <button type="button" onClick={() => window.print()} className="hsk-btn inline-flex w-full items-center justify-center gap-2">
          <Printer size={17} aria-hidden /> PDF로 저장 · 인쇄
        </button>
        <p className="text-[12px] leading-relaxed text-muted">
          인쇄 창이 열리면 프린터(대상)를 <b>PDF로 저장</b>으로 고르세요. 아래는 미리보기예요. 마지막 쪽에 정답과 해설이 있어요.
        </p>
      </div>

      <article className="hsk-print-root rounded-xl2 border border-hairline p-5 shadow-hsk">
        <header className="border-b-2 border-[#111] pb-3">
          <p className="text-[11px] tracking-[0.2em] text-[#555]">errornote · HSK 练习</p>
          <h1 className="mt-1 font-serif text-[22px] font-semibold">{title || "HSK 유형별 연습 문제지"}</h1>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[12px] text-[#333]">
            <span>급수: {levelLabel}</span>
            <span>문항 수: {items.length}</span>
            <span>날짜: {dateStr}</span>
          </div>
          <p className="mt-1 text-[11.5px] text-[#555]">유형: {typeLabels.join(" · ")}</p>
          <div className="mt-3 flex gap-6 text-[13px]">
            <span>
              이름 <span className="inline-block w-32 border-b border-[#111]">&nbsp;</span>
            </span>
            <span>
              점수 <span className="inline-block w-16 border-b border-[#111]">&nbsp;</span> / {items.length}
            </span>
          </div>
        </header>

        <ol className="mt-4 space-y-5">
          {items.map((it, i) => {
            const showPassage = it.passage && it.passage !== items[i - 1]?.passage;
            return (
              <Fragment key={`${it.id}-${i}`}>
                {showPassage && (
                  <li className="hsk-print-avoid list-none rounded-md border border-[#bbb] p-3">
                    <p className="mb-1 text-[11px] font-bold text-[#555]">[지문] 다음 글을 읽고 물음에 답하세요.</p>
                    <div
                      className="font-cn-sans text-[14px] leading-[1.9]"
                      // 데이터 파일의 정적 지문 HTML
                      dangerouslySetInnerHTML={{ __html: it.passage! }}
                    />
                  </li>
                )}
                <li className="hsk-print-avoid list-none">
                  <p className="text-[11px] font-semibold text-[#666]">
                    {i + 1}. {QLABEL[it.mode] ?? ""}
                    {it.lv ? ` · HSK ${it.lv}급` : ""}
                  </p>
                  <div
                    className="hsk-rich mt-0.5 font-cn-sans text-[14.5px] leading-[1.85]"
                    dangerouslySetInnerHTML={{ __html: qhtmlFor(it, escapeHtml) }}
                  />
                  {it.ui === "type" ? (
                    <p className="mt-2 font-cn-sans text-[14px]">답: ________________________</p>
                  ) : it.ui === "arrange" ? (
                    <div className="mt-1.5 font-cn-sans text-[14px]">
                      <p>{(it.tk ?? []).map((t) => `[ ${t} ]`).join("  ")}</p>
                      <p className="mt-2">→ ____________________________________</p>
                    </div>
                  ) : (
                  <ul className="mt-1.5 grid gap-x-6 gap-y-1 sm:grid-cols-2">
                    {it.o.map((op, k) => (
                      <li key={k} className="font-cn-sans text-[14px]">
                        <span className="mr-1.5 inline-flex h-[18px] w-[18px] items-center justify-center rounded-full border border-[#111] text-[11px] font-bold">
                          {"ABCD"[k]}
                        </span>
                        {op}
                      </li>
                    ))}
                  </ul>
                  )}
                </li>
              </Fragment>
            );
          })}
        </ol>

        <section className="hsk-print-break mt-8 border-t-2 border-[#111] pt-4">
          <h2 className="font-serif text-[18px] font-semibold">정답 · 해설</h2>
          <p className="mt-2 font-mono text-[13px]">
            {items.map((it, i) => `${i + 1}-${it.ui === "type" || it.ui === "arrange" ? it.o[it.a] : "ABCD"[it.a]}`).join("   ")}
          </p>
          <ol className="mt-3 space-y-2.5">
            {items.map((it, i) => (
              <li key={`${it.id}-ans-${i}`} className="hsk-print-avoid list-none text-[12.5px] leading-relaxed">
                <b>
                  {i + 1}. {it.ui === "type" || it.ui === "arrange" ? "" : "ABCD"[it.a]}
                </b>{" "}
                <span className="font-cn-sans">{it.o[it.a]}</span>
                <span className="text-[#333]"> — {it.e}</span>
              </li>
            ))}
          </ol>
        </section>
      </article>
    </div>
  );
}
