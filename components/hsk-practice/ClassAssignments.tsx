"use client";

import { useCallback, useEffect, useState } from "react";
import { bumpQuizDone } from "./daily-goal";
import { QLABEL, QLABEL_KO } from "@/lib/hsk-practice/constants";
import { resolveItems } from "@/lib/hsk-practice/assignment";
import { escapeHtml, qhtmlFor } from "@/lib/hsk-practice/quiz";
import type { QuestionBank, QuizItem } from "@/lib/hsk-practice/types";
import PrintSheet from "./PrintSheet";
import { Notice, Rich } from "./ui";
import AnswerInput from "./AnswerInput";
import { isOpenUi } from "@/lib/hsk-practice/answer";
import { useWhyWrong } from "./why-wrong";

// 학생: 교수님이 반에 배포한 HSK 문제 세트 — 목록 · 한 페이지에서 풀기 · 제출 결과 · PDF.

interface Sub {
  score: number;
  total: number;
  submitted_at: string;
}
interface SetItem {
  id: string;
  title: string;
  modes: string[];
  level: string;
  question_ids: string[];
  due_date: string | null;
  created_at: string;
  classes: { name: string } | null;
  submission: Sub | null;
}
type Graded = { id: string; chosen: string | null; correct: boolean };

const LEVEL_LABEL: Record<string, string> = { all: "전체", "4": "4급", "5": "5급", "6": "6급" };
const fmt = (iso: string) => new Date(iso).toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });

export type ClassActive = { set: SetItem; view: "solve" | "pdf" };

// 활성 세트(active)는 부모가 들고 있다 — 풀이 화면으로 바뀌어도(컴포넌트가 다시 마운트돼도) 유지되게.
export default function ClassAssignments({
  bank,
  active,
  onActive,
  backLabel = "← 문제 화면으로",
}: {
  bank: QuestionBank;
  active: ClassActive | null;
  onActive: (a: ClassActive | null) => void;
  backLabel?: string;
}) {
  const [list, setList] = useState<SetItem[] | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const whyWrong = useWhyWrong();
  const [result, setResult] = useState<{ score: number; total: number; answers: Graded[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await fetch("/api/hsk-practice/assignments", { cache: "no-store" });
    const j = await r.json().catch(() => ({}));
    setList(r.ok && j.role === "student" ? j.items ?? [] : []);
  }, []);

  useEffect(() => {
    if (!active) void load();
  }, [active, load]);

  // 이미 제출한 세트면 채점 결과를 불러온다
  const activeId = active?.view === "solve" && active.set.submission ? active.set.id : null;
  useEffect(() => {
    if (!activeId) return;
    let alive = true;
    void (async () => {
      const r = await fetch(`/api/hsk-practice/assignments/${activeId}`, { cache: "no-store" });
      const j = await r.json().catch(() => null);
      if (alive && r.ok && j?.submission) setResult({ score: j.submission.score, total: j.submission.total, answers: j.submission.answers ?? [] });
    })();
    return () => {
      alive = false;
    };
  }, [activeId]);

  const open = (set: SetItem, view: "solve" | "pdf") => {
    onActive({ set, view });
    window.scrollTo(0, 0);
  };

  const close = () => onActive(null);

  if (!list || !list.length) {
    if (!active) return null;
  }

  if (active?.view === "pdf") {
    return (
      <PrintSheet
        items={resolveItems(bank, active.set.question_ids)}
        levelLabel={LEVEL_LABEL[active.set.level] ?? "전체"}
        typeLabels={active.set.modes.map((m) => QLABEL_KO[m] ?? m)}
        title={active.set.title}
        hideReshuffle
        backLabel={backLabel}
        onBack={close}
        onReshuffle={close}
      />
    );
  }

  if (active) {
    const set = active.set;
    const items = resolveItems(bank, set.question_ids);
    const gmap = new Map((result?.answers ?? []).map((g) => [g.id, g]));
    const done = !!result;
    const answered = Object.keys(answers).length;

    const submit = async () => {
      if (answered < items.length && !window.confirm(`${items.length - answered}문항을 아직 안 풀었어요. 그래도 제출할까요? (제출은 한 번만 할 수 있어요)`)) return;
      setBusy(true);
      setErr(null);
      try {
        const r = await fetch(`/api/hsk-practice/assignments/${set.id}/submit`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ answers }),
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || "제출하지 못했어요.");
        setResult(j);
        bumpQuizDone(answered); // 오늘의 목표 'HSK 문제' 카운트
        window.scrollTo(0, 0);
      } catch (e) {
        setErr((e as Error).message);
      } finally {
        setBusy(false);
      }
    };

    let lastPassage: string | undefined;
    return (
      <div className="space-y-4">
        <button type="button" onClick={close} className="rounded-lg border border-line2 bg-raise px-2.5 py-1 text-[12px] font-semibold text-bodytx hover:text-ink">
          {backLabel}
        </button>
        <header>
          <p className="hsk-eyebrow">📮 {set.classes?.name ?? "수업"} · 교수님 배포</p>
          <h1 className="mt-1 font-serif text-xl text-ink">{set.title}</h1>
          <p className="mt-0.5 text-[12.5px] text-bodytx">
            {items.length}문항 · {LEVEL_LABEL[set.level] ?? "전체"}
            {set.due_date && ` · 마감 ${fmt(set.due_date)}`}
          </p>
        </header>

        {result && (
          <div className="hsk-card accent p-4">
            <p className="text-[12px] font-semibold text-muted">내 점수</p>
            <p className="font-serif text-3xl font-semibold text-ink">
              {result.score} <span className="text-lg text-muted">/ {result.total}</span>
            </p>
            <p className="mt-1 text-[12.5px] text-bodytx">아래에서 정답과 해설을 확인하세요. 결과는 교수님께도 전달됐어요.</p>
          </div>
        )}
        {err && <Notice>{err}</Notice>}

        <ol className="space-y-3">
          {items.map((it: QuizItem, i) => {
            const showPassage = it.passage && it.passage !== lastPassage;
            lastPassage = it.passage;
            const g = gmap.get(it.id);
            const chosen = done ? g?.chosen ?? null : answers[it.id] ?? null;
            const right = it.o[it.a];
            return (
              <li key={it.id} className="rounded-xl2 border border-hairline bg-surface p-4">
                {showPassage && <Rich html={it.passage!} className="mb-3 rounded-lg bg-surface-2 p-3 font-cn-sans text-[14px] leading-relaxed text-bodytx" />}
                <p className="text-[11.5px] font-semibold text-muted">
                  {i + 1}. {QLABEL[it.mode] ?? it.mode}
                  {done && (g?.correct ? <span className="ml-2 text-jade">✓ 정답</span> : <span className="ml-2 text-seal">✗ 오답</span>)}
                </p>
                <Rich html={qhtmlFor(it, escapeHtml)} className="mt-1 font-cn-sans text-[15px] leading-relaxed text-ink" />
                {isOpenUi(it) ? (
                  <div className="mt-2.5">
                    <AnswerInput item={it} value={chosen ?? undefined} onChange={(v) => setAnswers((a) => ({ ...a, [it.id]: v }))} disabled={done} reveal={done} />
                  </div>
                ) : (
                <div className="mt-2.5 grid gap-1.5" role="radiogroup" aria-label={`${i + 1}번 보기`}>
                  {it.o.map((opt, k) => {
                    const on = chosen === opt;
                    let cls = "border-line2 bg-raise text-ink hover:border-focus";
                    if (done) {
                      if (opt === right) cls = "border-jade bg-jade/10 text-ink";
                      else if (on) cls = "border-seal bg-seal-soft/60 text-ink";
                      else cls = "border-line2 bg-raise text-bodytx";
                    } else if (on) cls = "border-focus bg-surface-2 text-ink";
                    return (
                      <button
                        key={k}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        disabled={done}
                        onClick={() => setAnswers((a) => ({ ...a, [it.id]: opt }))}
                        className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-left text-[14px] ${cls}`}
                      >
                        <b className="text-muted">{String.fromCharCode(65 + k)}</b>
                        <span lang="zh" className="font-cn-sans">
                          {opt}
                        </span>
                      </button>
                    );
                  })}
                </div>
                )}
                {done && chosen && !isOpenUi(it) && chosen !== right && whyWrong(right, chosen) && (
                  <p className="mt-2.5 rounded-lg border border-seal/30 p-2.5 text-[13px] leading-relaxed text-ink">
                    <b className="text-seal">고른 답이 틀린 이유</b> · {whyWrong(right, chosen)}
                  </p>
                )}
                {done && it.e && <p className="mt-2.5 rounded-lg bg-surface-2 p-2.5 text-[13px] leading-relaxed text-bodytx">{it.e}</p>}
              </li>
            );
          })}
        </ol>

        {!done && (
          <div className="sticky bottom-20 z-10">
            <button type="button" onClick={() => void submit()} disabled={busy} className="hsk-btn w-full shadow-hsk">
              {busy ? "채점하는 중…" : `제출하기 (${answered}/${items.length} 풀었어요)`}
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <section className="rounded-xl3 border border-seal-soft bg-surface p-4">
      <p className="flex items-center gap-2">
        <span aria-hidden>📮</span>
        <b className="text-ink">교수님이 낸 문제</b>
      </p>
      <ul className="mt-2 space-y-2">
        {list!.map((s) => {
          const overdue = !s.submission && s.due_date && new Date(s.due_date) < new Date();
          return (
            <li key={s.id} className="rounded-xl2 border border-hairline bg-raise p-3">
              <div className="flex flex-wrap items-baseline gap-x-2">
                <b className="text-ink">{s.title}</b>
                <span className="text-[12px] text-muted">
                  {s.classes?.name} · {s.question_ids.length}문항
                  {s.due_date && ` · 마감 ${fmt(s.due_date)}`}
                </span>
              </div>
              <p className="mt-0.5 text-[12px] text-bodytx">
                {s.submission ? (
                  <span className="font-semibold text-jade">
                    제출 완료 · {s.submission.score}/{s.submission.total}점
                  </span>
                ) : overdue ? (
                  <span className="font-semibold text-seal">마감 지남 · 지금 제출해도 기록돼요</span>
                ) : (
                  <span>아직 안 풀었어요</span>
                )}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" onClick={() => open(s, "solve")} className="hsk-chip">
                  {s.submission ? "결과·해설 보기" : "온라인으로 풀기"}
                </button>
                <button type="button" onClick={() => open(s, "pdf")} className="hsk-chip">
                  PDF로 받기
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-[11.5px] text-muted">PDF로 풀었다면 '온라인으로 풀기'에서 답을 골라 제출해 주세요. 제출은 한 번만 할 수 있어요.</p>
    </section>
  );
}
