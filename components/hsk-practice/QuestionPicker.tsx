"use client";

import { useMemo, useState } from "react";
import { orderedGroups, QLABEL_KO } from "@/lib/hsk-practice/constants";
import { ASSIGNABLE_MODES, isAllowedQuestion, type AssignLevel } from "@/lib/hsk-practice/assignment";
import type { QuestionBank, QuizMode } from "@/lib/hsk-practice/types";

// 문제은행에서 문항을 한 개씩 골라 담는 선택기 — 교수 배포(직접 고르기)와 학생 문제 탭(골라서 PDF·풀기)이 함께 쓴다.

const strip = (html: string) =>
  html
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const PAGE = 30;

export default function QuestionPicker({
  bank,
  level,
  selected,
  onChange,
  max = 50,
}: {
  bank: QuestionBank;
  level: AssignLevel;
  selected: string[];
  onChange: (ids: string[]) => void;
  max?: number;
}) {
  const [mode, setMode] = useState<QuizMode>(ASSIGNABLE_MODES[0]);
  const [shown, setShown] = useState(PAGE);
  const sel = useMemo(() => new Set(selected), [selected]);

  const pool = (m: QuizMode) => (bank[m] || []).filter((q) => isAllowedQuestion(q) && (level === "all" || q.lv === Number(level)));
  const list = pool(mode);

  const toggle = (id: string) => {
    if (sel.has(id)) onChange(selected.filter((x) => x !== id));
    else if (selected.length < max) onChange([...selected, id]);
  };

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        {orderedGroups().map((g) => {
          const modes = g.modes.filter((m) => ASSIGNABLE_MODES.includes(m.mode));
          if (!modes.length) return null;
          return (
            <div key={g.label}>
              <p className="mb-1 text-[11px] font-bold text-muted">{g.label}</p>
              <div className="flex flex-wrap gap-1.5">
                {modes.map((m) => {
                  const n = pool(m.mode).length;
                  const picked = (bank[m.mode] || []).filter((q) => sel.has(q.id)).length;
                  return (
                    <button
                      key={m.mode}
                      type="button"
                      aria-pressed={mode === m.mode}
                      disabled={!n}
                      onClick={() => {
                        setMode(m.mode);
                        setShown(PAGE);
                      }}
                      className="hsk-chip disabled:opacity-40"
                    >
                      {QLABEL_KO[m.mode]} <span className="opacity-60">{n}</span>
                      {picked > 0 && <b className="ml-1 text-seal">✓{picked}</b>}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex items-center gap-2 text-[12px]">
        <b className="text-ink">
          {selected.length}문항 선택됨{max < 999 && <span className="font-normal text-muted"> (최대 {max})</span>}
        </b>
        {selected.length > 0 && (
          <button type="button" onClick={() => onChange([])} className="ml-auto text-muted underline hover:text-seal">
            모두 해제
          </button>
        )}
      </div>

      <ul className="max-h-[420px] space-y-1.5 overflow-y-auto rounded-xl2 border border-hairline bg-surface-2 p-2">
        {list.slice(0, shown).map((q, i) => {
          const on = sel.has(q.id);
          const text = strip(q.q) || strip(q.passage ?? "") || q.o.join(" / ");
          return (
            <li key={q.id}>
              <label
                className={`flex cursor-pointer items-start gap-2 rounded-lg border px-2.5 py-2 text-[13px] ${
                  on ? "border-seal bg-surface" : "border-transparent bg-surface/60 hover:border-line2"
                }`}
              >
                <input type="checkbox" checked={on} onChange={() => toggle(q.id)} className="mt-0.5 accent-[var(--seal)]" />
                <span className="min-w-0 flex-1">
                  <span className="mr-1.5 text-[11px] font-semibold text-muted">
                    {i + 1}. {q.lv}급{q.passage ? " · 지문" : ""}
                  </span>
                  <span lang="zh" className="font-cn-sans text-ink">
                    {text.length > 70 ? `${text.slice(0, 70)}…` : text}
                  </span>
                  <span lang="zh" className="mt-0.5 block truncate font-cn-sans text-[11.5px] text-muted">
                    {q.o.map((o, k) => `${String.fromCharCode(65 + k)}. ${strip(o)}`).join("  ")}
                  </span>
                </span>
              </label>
            </li>
          );
        })}
        {list.length > shown && (
          <li>
            <button type="button" onClick={() => setShown((s) => s + PAGE)} className="w-full rounded-lg py-2 text-[12.5px] font-semibold text-bodytx hover:text-ink">
              더 보기 ({list.length - shown}개 남음)
            </button>
          </li>
        )}
        {!list.length && <li className="py-4 text-center text-[12.5px] text-muted">이 급수에 해당하는 문항이 없어요.</li>}
      </ul>
    </div>
  );
}
