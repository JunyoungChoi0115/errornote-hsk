"use client";

import { useMemo, useState } from "react";
import { Volume2 } from "lucide-react";
import { useHskData } from "@/lib/hsk-practice/data";
import { AREA_UNITS, CONCEPT_UNITS, pickConceptItems, type ConceptArea } from "@/lib/hsk-practice/concepts";
import { QLABEL } from "@/lib/hsk-practice/constants";
import { escapeHtml, qhtmlFor } from "@/lib/hsk-practice/quiz";
import { ttsSupported } from "@/lib/hsk-practice/tts";
import { playListening } from "@/lib/hsk-practice/listen-audio";
import type { QuizItem } from "@/lib/hsk-practice/types";
import WorksheetSolver from "./WorksheetSolver";
import { LoadState, Rich } from "./ui";

// 실전 HSK '개념 학습' (무료) — 문법 강의 노트 + 개념 설명 → 문제은행 예제 2개(정답·해설 공개) → 확인 문제 5개 풀기.

const AREA_LABEL: Record<ConceptArea, string> = { listening: "듣기", reading: "독해", writing: "쓰기" };

export default function ConceptStudy({ area, level }: { area: ConceptArea; level: number }) {
  const { data, error } = useHskData("questions", "grammar");
  const units = AREA_UNITS[area].map((id) => CONCEPT_UNITS[id]);
  const [unitId, setUnitId] = useState(units[0].id);
  const [seed, setSeed] = useState(0);
  const [solve, setSolve] = useState<QuizItem[] | null>(null);
  const unit = CONCEPT_UNITS[unitId];

  const examples = useMemo(
    () => (data ? pickConceptItems(data.questions, unit.modes, level, 2) : []),
    // seed 가 바뀌면 다른 예제
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, unitId, level, seed],
  );

  if (!data) return <LoadState error={error} />;

  if (solve) {
    return <WorksheetSolver items={solve} title={`확인 문제 · ${unit.title}`} onBack={() => setSolve(null)} />;
  }

  const startCheck = () => {
    const items = pickConceptItems(data.questions, unit.modes, level, 5, examples.map((e) => e.id));
    if (items.length) {
      setSolve(items);
      window.scrollTo(0, 0);
    }
  };

  return (
    <div className="space-y-4">
      <header>
        <p className="hsk-eyebrow">개념 학습 · HSK {level}급 · {AREA_LABEL[area]}</p>
        <h1 className="mt-1 font-serif text-xl text-ink">개념 → 예제 → 확인 문제</h1>
        <p className="mt-0.5 text-[12.5px] text-bodytx">단원을 고르면 개념을 정리하고, 문제은행의 예제로 이해한 뒤, 확인 문제를 풀어요.</p>
      </header>

      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="개념 단원">
        {units.map((u) => (
          <button
            key={u.id}
            type="button"
            role="tab"
            aria-selected={u.id === unitId}
            onClick={() => {
              setUnitId(u.id);
              setSeed(0);
            }}
            className="hsk-chip"
            aria-pressed={u.id === unitId}
          >
            {u.title}
          </button>
        ))}
      </div>

      <section className="hsk-card accent p-4 sm:p-5">
        <p className="hsk-eyebrow">① 개념</p>
        <h2 className="mt-1 text-[18px] text-ink">{unit.title}</h2>
        <div className="hsk-article mt-2 text-[14px] leading-[1.8] text-bodytx" dangerouslySetInnerHTML={{ __html: unit.html }} />
        {unit.articles?.length ? (
          <div className="mt-3 divide-y divide-hairline border-t border-hairline">
            {unit.articles.map((i) => {
              const a = data.grammar.articles[i];
              if (!a) return null;
              return (
                <details key={i} className="group py-2.5">
                  <summary className="flex cursor-pointer list-none items-start gap-3">
                    <span className="mt-0.5 w-[5.5em] flex-none text-[11px] font-bold text-seal">{a.eyebrow}</span>
                    <span className="min-w-0 flex-1 text-[14px] font-semibold text-ink">{a.title}</span>
                    <span className="text-muted transition-transform group-open:rotate-180" aria-hidden>
                      ▾
                    </span>
                  </summary>
                  <div className="hsk-article mt-2 text-[13.5px] leading-[1.8] text-bodytx" dangerouslySetInnerHTML={{ __html: a.html }} />
                </details>
              );
            })}
          </div>
        ) : null}
      </section>

      <section className="space-y-2">
        <div className="flex items-baseline justify-between">
          <p className="hsk-eyebrow">② 예제로 이해하기</p>
          <button type="button" onClick={() => setSeed((s) => s + 1)} className="text-[12px] font-semibold text-bodytx underline">
            다른 예제
          </button>
        </div>
        {examples.map((it, i) => (
          <article key={it.id} className="rounded-xl2 border border-hairline bg-surface p-4">
            <p className="text-[11.5px] font-semibold text-muted">
              예제 {i + 1} · {QLABEL[it.mode] ?? it.mode}
              {it.lv ? ` · HSK ${it.lv}급` : ""}
            </p>
            {it.audio && (
              <div className="mt-2 rounded-lg bg-surface-2 p-3">
                {ttsSupported() && (
                  <button type="button" onClick={() => void playListening(it.audio!)} className="hsk-chip mb-1.5 inline-flex items-center gap-1">
                    <Volume2 size={14} aria-hidden /> 대본 듣기
                  </button>
                )}
                <p lang="zh" className="font-cn-sans text-[13.5px] leading-relaxed text-bodytx">
                  {it.audio}
                </p>
              </div>
            )}
            {it.passage && <Rich html={it.passage} className="mt-2 rounded-lg bg-surface-2 p-3 font-cn-sans text-[13.5px] leading-relaxed text-bodytx" />}
            <Rich html={qhtmlFor(it, escapeHtml)} className="mt-1.5 font-cn-sans text-[15px] leading-relaxed text-ink" />
            <ul className="mt-2 grid gap-1">
              {it.o.map((op, k) => (
                <li
                  key={k}
                  className={`rounded-lg px-2.5 py-1.5 font-cn-sans text-[14px] ${k === it.a ? "border border-jade bg-jade/10 font-semibold text-ink" : "text-bodytx"}`}
                >
                  {"ABCD"[k]}. {op}
                  {k === it.a && <span className="ml-1 text-[12px] text-jade">✓ 정답</span>}
                </li>
              ))}
            </ul>
            {it.e && <p className="mt-2 rounded-lg bg-surface-2 p-2.5 text-[13px] leading-relaxed text-bodytx">💡 {it.e}</p>}
          </article>
        ))}
        {!examples.length && <p className="text-[13px] text-muted">이 단원 예제가 아직 없어요.</p>}
      </section>

      <section className="hsk-card p-4">
        <p className="hsk-eyebrow">③ 확인 문제</p>
        <p className="mt-1 text-[13px] text-bodytx">
          방금 배운 &lsquo;{unit.title}&rsquo; 유형 5문항을 풀어요. 다 풀면 결과지(PDF)를 받거나 교수님께 보낼 수 있어요.
        </p>
        <button type="button" onClick={startCheck} className="hsk-btn mt-3 w-full">
          확인 문제 5문항 풀기
        </button>
      </section>
    </div>
  );
}
