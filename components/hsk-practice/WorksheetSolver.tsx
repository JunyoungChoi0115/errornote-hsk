"use client";

import { useState } from "react";
import { QLABEL } from "@/lib/hsk-practice/constants";
import { escapeHtml, qhtmlFor } from "@/lib/hsk-practice/quiz";
import type { QuizItem } from "@/lib/hsk-practice/types";
import ResultSheet from "./ResultSheet";
import SendToProfessor from "./SendToProfessor";
import { Rich } from "./ui";
import { Volume2 } from "lucide-react";
import { ttsSupported } from "@/lib/hsk-practice/tts";
import { playListening } from "@/lib/hsk-practice/listen-audio";
import { bumpQuizDone } from "./daily-goal";
import AnswerInput from "./AnswerInput";
import { isOpenUi, isRight } from "@/lib/hsk-practice/answer";

// 문제지 온라인 풀이 — 한 화면에 모든 문항을 띄워 답을 고르고, 다 풀면 채점해
// 결과지(고른 답·정답·해설, PDF 저장)를 보여주고 그대로 교수님께 제출할 수 있다.

export default function WorksheetSolver({
  items,
  title,
  onBack,
  onGraded,
}: {
  items: QuizItem[];
  title: string;
  onBack: () => void;
  /** 채점 직후 문항별 정오 — 오답 간격 복습 등에 씀 */
  onGraded?: (results: { id: string; ok: boolean }[]) => void;
}) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [graded, setGraded] = useState(false);
  const answered = items.filter((it) => answers[it.id] !== undefined).length;
  const today = new Date();
  const sheetTitle = `${title} (${today.getMonth() + 1}/${today.getDate()})`;

  if (graded) {
    const rows = items.map((item) => ({ item, chosen: answers[item.id] ?? null }));
    return (
      <div className="space-y-3">
        <ResultSheet
          title={sheetTitle}
          meta={[`날짜: ${today.toLocaleDateString("ko-KR")}`, `문항 수: ${items.length}`]}
          rows={rows}
          onBack={onBack}
          backLabel="← 문제 화면으로"
          actions={items.every((it) => it.mode === "final") ? undefined : <SendToProfessor title={sheetTitle} answers={rows.map((r) => ({ id: r.item.id, chosen: r.chosen }))} />}
        />
      </div>
    );
  }

  const finish = () => {
    if (answered < items.length && !window.confirm(`${items.length - answered}문항을 아직 안 풀었어요. 채점할까요?`)) return;
    setGraded(true);
    onGraded?.(items.map((it) => ({ id: it.id, ok: isRight(it, answers[it.id]) })));
    bumpQuizDone(answered); // 오늘의 목표 'HSK 문제' 카운트
    window.scrollTo(0, 0);
  };

  return (
    <div className="space-y-4">
      <button type="button" onClick={onBack} className="rounded-lg border border-line2 bg-raise px-2.5 py-1 text-[12px] font-semibold text-bodytx hover:text-ink">
        ← 문제 화면으로
      </button>
      <header>
        <p className="hsk-eyebrow">온라인 문제지</p>
        <h1 className="mt-1 font-serif text-xl text-ink">{title}</h1>
        <p className="mt-0.5 text-[12.5px] text-bodytx">
          {items.length}문항 · 다 풀고 맨 아래 &lsquo;채점하기&rsquo;를 누르면 결과지가 나오고, PDF로 저장하거나 교수님께 제출할 수 있어요.
        </p>
      </header>

      <ol className="space-y-3">
        {items.map((it, i) => {
          const showPassage = it.passage && it.passage !== items[i - 1]?.passage;
          const chosen = answers[it.id];
          return (
            <li key={`${it.id}-${i}`} className="rounded-xl2 border border-hairline bg-surface p-4">
              {showPassage && <Rich html={it.passage!} className="mb-3 rounded-lg bg-surface-2 p-3 font-cn-sans text-[14px] leading-relaxed text-bodytx" />}
              <p className="text-[11.5px] font-semibold text-muted">
                {i + 1}. {QLABEL[it.mode] ?? it.mode}
                {it.lv ? ` · HSK ${it.lv}급` : ""}
              </p>
              {it.audio && ttsSupported() && (
                <button type="button" onClick={() => void playListening(it.audio!)} className="hsk-chip mt-1.5 inline-flex items-center gap-1">
                  <Volume2 size={14} aria-hidden /> 듣기
                </button>
              )}
              <Rich html={qhtmlFor(it, escapeHtml)} className="mt-1 font-cn-sans text-[15px] leading-relaxed text-ink" />
              {isOpenUi(it) ? (
                <div className="mt-2.5">
                  <AnswerInput item={it} value={chosen} onChange={(v) => setAnswers((a) => ({ ...a, [it.id]: v }))} />
                </div>
              ) : (
              <div className="mt-2.5 grid gap-1.5" role="radiogroup" aria-label={`${i + 1}번 보기`}>
                {it.o.map((opt, k) => {
                  const on = chosen === opt;
                  return (
                    <button
                      key={k}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => setAnswers((a) => ({ ...a, [it.id]: opt }))}
                      className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-left text-[14px] ${
                        on ? "border-focus bg-surface-2 text-ink" : "border-line2 bg-raise text-ink hover:border-focus"
                      }`}
                    >
                      <b className={on ? "text-seal" : "text-muted"}>{"ABCD"[k]}</b>
                      <span lang="zh" className="font-cn-sans">
                        {opt}
                      </span>
                    </button>
                  );
                })}
              </div>
              )}
            </li>
          );
        })}
      </ol>

      <div className="sticky bottom-20 z-10">
        <button type="button" onClick={finish} className="hsk-btn w-full shadow-hsk">
          채점하기 ({answered}/{items.length} 풀었어요)
        </button>
      </div>
    </div>
  );
}
