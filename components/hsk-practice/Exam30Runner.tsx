"use client";

// HSK 3.0 문제 풀이 화면 — 시험지처럼 '녹음·지문 한 개 + 딸린 문항 전부'를 한 화면에 둔다.
//  · 파트 연습(practice): 화면의 문항을 다 고르고 '채점'하면 그 화면만 정답·해설을 보여 준다.
//  · 모의고사(mock): 끝까지 정답을 보여 주지 않는다. 앞뒤로 오가며 고치고, 답안지에서 번호로 건너뛰고,
//    마지막에 '제출하고 채점'하면 한꺼번에 채점해 파트별 점수와 문항별 해설을 보여 준다.
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Loader2, Volume2, X } from "lucide-react";
import { escapeHtml, qhtmlFor } from "@/lib/hsk-practice/quiz";
import { ttsSupported } from "@/lib/hsk-practice/tts";
import { playListening, stopListening } from "@/lib/hsk-practice/listen-audio";
import { todayStr } from "@/lib/hsk-practice/progress";
import { isOpenUi, isRight } from "@/lib/hsk-practice/answer";
import { classify30, PART30, SEC30_KO, type PartKey } from "@/lib/hsk-practice/exam30";
import type { HskProgress, QuizItem, QuizMode } from "@/lib/hsk-practice/types";
import { Rich } from "./ui";
import AnswerInput from "./AnswerInput";
import ResultSheet from "./ResultSheet";
import SendToProfessor from "./SendToProfessor";

type Update = (fn: (d: HskProgress) => void, activity?: { studied?: boolean; correct?: number }) => void;

interface Props {
  items: QuizItem[];
  title: string;
  mock: boolean;
  progress: HskProgress;
  update: Update;
  onExit: () => void;
  onRetry: () => void;
}

const groupKey = (it: QuizItem) => (it.audio ? `a:${it.audio}` : it.passage ? `p:${it.passage}` : `i:${it.id}`);
/** 문항 앞 원래 번호("20. ") 떼기 — 이 시험지 번호를 새로 붙인다 */
const NUM = /^(\s*(?:<[^>]+>\s*)*)\d+\s*[.．、]\s*/;
const strip = (it: QuizItem): QuizItem => ({ ...it, q: it.q.replace(NUM, "$1"), ...(it.qhtml ? { qhtml: it.qhtml.replace(NUM, "$1") } : {}) });

interface Page {
  start: number;
  items: QuizItem[];
}
function pagesOf(items: QuizItem[]): Page[] {
  const out: Page[] = [];
  items.forEach((it, k) => {
    const last = out[out.length - 1];
    if (last && groupKey(last.items[0]) === groupKey(it) && (it.audio || it.passage)) last.items.push(it);
    else out.push({ start: k, items: [it] });
  });
  return out;
}

const partOf = (it: QuizItem): PartKey | null => classify30(it.mode, it).part ?? null;

export default function Exam30Runner({ items: raw, title, mock, progress, update, onExit, onRetry }: Props) {
  const items = useMemo(() => raw.map(strip), [raw]);
  const pages = useMemo(() => pagesOf(items), [items]);
  const [pi, setPi] = useState(0);
  /** 문항 번호(0부터) → 고른 답(보기 글자 또는 입력한 답) */
  const [ans, setAns] = useState<Record<number, string>>({});
  /** 파트 연습: 채점한 화면 */
  const [checked, setChecked] = useState<Set<number>>(new Set());
  const [submitted, setSubmitted] = useState(false);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [showSheet, setShowSheet] = useState(false);
  const [audioState, setAudioState] = useState<"loading" | "playing" | "idle">("idle");
  /** 모의고사: 녹음을 한 번 튼 화면(실제 시험처럼 다시 듣기 없음) */
  const [played, setPlayed] = useState<Set<number>>(new Set());
  const piRef = useRef(0);
  piRef.current = pi;
  const play = (text: string) => {
    const at = piRef.current;
    void playListening(text, (st) => {
      setAudioState(st);
      // 서버 음성이 재생되거나(playing), 브라우저 음성으로 넘어가 읽기 시작하면(idle) 들은 것으로
      if (st !== "loading") setPlayed((s) => (s.has(at) ? s : new Set(s).add(at)));
    });
  };
  const page = pages[Math.min(pi, pages.length - 1)];
  const head = page.items[0];
  const done = mock ? submitted : pi >= pages.length;
  const pageChecked = checked.has(pi);

  // 듣기 화면은 열릴 때 한 번 자동 재생(모의고사는 이미 들은 화면이면 다시 틀지 않음)
  useEffect(() => {
    if (!done && head.mode === "listen" && head.audio && !(mock && played.has(pi))) {
      const t = setTimeout(() => play(head.audio!), 350);
      return () => {
        clearTimeout(t);
        stopListening();
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pi, done, head]);

  const okAt = (k: number) => {
    const it = items[k];
    const a = ans[k];
    if (a == null || a === "") return false;
    return isOpenUi(it) ? isRight(it, a) : a === it.o[it.a];
  };

  /** 채점 결과를 학습 기록(오답 노트·통계)에 남긴다 */
  const record = (ks: number[]) => {
    let good = 0;
    update(
      (p) => {
        for (const k of ks) {
          const item = items[k];
          const ok = okAt(k);
          if (ok) good++;
          const mode = item.mode;
          const st = p.quiz.stats[mode] || (p.quiz.stats[mode] = { seen: 0, correct: 0 });
          st.seen++;
          if (ok) {
            st.correct++;
            delete p.quiz.wrong[item.id];
          } else {
            const w = p.quiz.wrong[item.id] || { mode: mode as QuizMode, n: 0, ts: "", q: "", o: [], a: 0, e: "" };
            const orig = raw[k];
            Object.assign(w, {
              mode,
              n: (w.n || 0) + 1,
              ts: todayStr(),
              q: orig.q,
              o: orig.o,
              a: orig.a,
              e: orig.e,
              src: orig.src,
              ...(orig.passage ? { passage: orig.passage } : {}),
              ...(orig.audio ? { audio: orig.audio } : {}),
              ...(orig.orig ? { orig: 1 as const } : {}),
              ...(orig.ui ? { ui: orig.ui, tk: orig.tk, acc: orig.acc } : {}),
            });
            p.quiz.wrong[item.id] = w;
          }
          p.quiz.done[item.id] = { d: todayStr(), ok };
          const day = p.daily[todayStr()] || (p.daily[todayStr()] = { n: 0, r: 0 });
          day.q = (day.q || 0) + 1;
          if (ok) day.qc = (day.qc || 0) + 1;
        }
      },
      { studied: true, correct: ks.filter((k) => okAt(k)).length || undefined },
    );
    return good;
  };

  const pageKs = page.items.map((_, j) => page.start + j);
  const pageFilled = pageKs.every((k) => (ans[k] ?? "").trim() !== "");
  const answeredN = items.filter((_, k) => (ans[k] ?? "").trim() !== "").length;

  const go = (to: number) => {
    stopListening();
    setPi(Math.max(0, Math.min(pages.length - 1, to)));
    window.scrollTo(0, 0);
  };

  // ── 결과 ──
  if (done) {
    const all = items.map((_, k) => k);
    const score = all.filter(okAt).length;
    const log = all.map((k) => ({ item: raw[k], chosen: ans[k] ?? null }));
    const today = new Date();
    const sheetTitle = `${title} (${today.getMonth() + 1}/${today.getDate()})`;
    if (showSheet)
      return (
        <ResultSheet
          title={sheetTitle}
          meta={[`날짜: ${today.toLocaleDateString("ko-KR")}`, `문항 수: ${items.length}`]}
          rows={log}
          onBack={() => setShowSheet(false)}
          backLabel="← 결과로"
          actions={<SendToProfessor title={sheetTitle} answers={log.map((r) => ({ id: r.item.id, chosen: r.chosen }))} />}
        />
      );
    // 파트별 점수
    const byPart = new Map<string, { ok: number; n: number }>();
    all.forEach((k) => {
      const pk = partOf(raw[k]);
      const label = pk ? `${SEC30_KO[PART30[pk].sec]} ${PART30[pk].no}부분` : "기타";
      const b = byPart.get(label) ?? { ok: 0, n: 0 };
      b.n++;
      if (okAt(k)) b.ok++;
      byPart.set(label, b);
    });
    return (
      <div className="space-y-3">
        <div className="hsk-card p-5">
          <p className="hsk-eyebrow">{mock ? "모의고사 채점 결과" : "결과"}</p>
          <p className="mt-1 font-serif text-ink">
            <span className="text-[40px] font-semibold text-seal">{score}</span>
            <span className="ml-1 text-bodytx">/ {items.length} 정답</span>
            <span className="ml-2 text-[15px] text-muted">({Math.round((score / Math.max(1, items.length)) * 100)}점 환산)</span>
          </p>
          <div className="hsk-progress my-3">
            <i style={{ width: `${(score / Math.max(1, items.length)) * 100}%` }} />
          </div>
          {byPart.size > 1 && (
            <ul className="grid gap-1.5 sm:grid-cols-2">
              {[...byPart].map(([label, b]) => (
                <li key={label} className="flex items-center justify-between rounded-lg bg-surface-2 px-3 py-1.5 text-[13px]">
                  <span className="font-semibold text-ink">{label}</span>
                  <span className="tabular-nums text-bodytx">
                    {b.ok} / {b.n}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <button type="button" className="hsk-btn w-full" onClick={() => setShowSheet(true)}>
              📄 풀이 결과지 (PDF)
            </button>
            <SendToProfessor title={sheetTitle} answers={log.map((r) => ({ id: r.item.id, chosen: r.chosen }))} />
          </div>
          <button type="button" className="hsk-btn ghost mt-2 w-full" onClick={onExit}>
            다른 유형 풀기
          </button>
          <button type="button" className="hsk-btn ghost mt-2 w-full" onClick={onRetry}>
            {mock ? "새 모의고사 다시" : "같은 유형 다시"}
          </button>
        </div>
        {mock && (
          <div className="hsk-card p-4 sm:p-5">
            <h3 className="mb-1 font-sans text-sm font-bold text-ink">문항별 정답·해설</h3>
            <AnswerGrid n={items.length} state={(k) => (okAt(k) ? "ok" : "bad")} onPick={(k) => document.getElementById(`r30-${k}`)?.scrollIntoView({ behavior: "smooth", block: "start" })} />
            <div className="mt-3 space-y-4">
              {pages.map((pg, pj) => (
                <div key={pj} className="rounded-xl2 border border-hairline p-3">
                  <Stimulus item={pg.items[0]} showScript />
                  <div className="space-y-4">
                    {pg.items.map((it, j) => (
                      <div key={it.id} id={`r30-${pg.start + j}`} className="scroll-mt-4">
                        <Question no={pg.start + j + 1} item={it} value={ans[pg.start + j]} reveal onChange={() => {}} />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  const last = pi === pages.length - 1;
  return (
    <div>
      <button
        type="button"
        onClick={onExit}
        className="mb-3 rounded-lg border border-line2 bg-raise px-2.5 py-1 text-[12px] font-semibold text-bodytx hover:text-ink"
      >
        ← 유형 선택으로
      </button>
      <div className="hsk-progress mb-3">
        <i style={{ width: `${((mock ? answeredN : page.start) / items.length) * 100}%` }} />
      </div>
      {mock && (
        <div className="hsk-card mb-3 p-3">
          <div className="mb-1.5 flex items-center justify-between text-[12px] font-semibold text-muted">
            <span>답안지 · 번호를 누르면 그 문제로 가요</span>
            <span className="tabular-nums">
              {answeredN} / {items.length} 답함
            </span>
          </div>
          <AnswerGrid
            n={items.length}
            current={pageKs}
            state={(k) => ((ans[k] ?? "").trim() ? "done" : "")}
            onPick={(k) => go(pages.findIndex((pg) => k >= pg.start && k < pg.start + pg.items.length))}
          />
        </div>
      )}
      <div className="hsk-card p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[12px] font-semibold text-muted">
          <span>{title}</span>
          <span className="font-mono">
            {page.items.length > 1 ? `${page.start + 1}–${page.start + page.items.length}` : page.start + 1} / {items.length}
          </span>
        </div>
        {head.mode === "listen" && head.audio && (
          <div className="mb-3 flex flex-wrap items-center gap-3">
            {(() => {
              // 모의고사: 아직 안 들었으면 '듣기(1회)' — 자동 재생이 막힌 브라우저용, 한 번 들으면 잠김
              const lock = mock && played.has(pi);
              const busy = audioState !== "idle";
              return (
                <button
                  type="button"
                  className="hsk-btn inline-flex items-center gap-1.5 px-4 py-2.5 disabled:opacity-50"
                  disabled={mock && (lock || busy)}
                  onClick={() => play(head.audio!)}
                >
                  {audioState === "loading" ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Volume2 size={16} aria-hidden />}
                  {audioState === "loading" ? "음성 만드는 중…" : !mock ? "다시 듣기" : audioState === "playing" ? "듣는 중…" : lock ? "이미 들었어요" : "듣기 (1회)"}
                </button>
              );
            })()}
            <span className="text-[12px] text-muted">
              {audioState === "loading"
                ? "성우 음성을 만드는 중이에요(처음 한 번 2~5초)."
                : mock && ttsSupported()
                  ? "모의고사는 실제 시험처럼 녹음을 한 번만 들을 수 있어요."
                : !ttsSupported()
                  ? "이 브라우저는 음성 합성을 지원하지 않아 아래 스크립트를 읽고 푸세요."
                  : page.items.length > 1
                    ? `한 번 듣고 아래 ${page.items.length}문제를 모두 푸세요.`
                    : "듣고 알맞은 답을 고르세요."}
            </span>
          </div>
        )}
        <Stimulus item={head} showScript={(!mock && pageChecked) || !ttsSupported()} hideAudio />
        <div className="space-y-5">
          {page.items.map((it, j) => {
            const k = page.start + j;
            return (
              <Question
                key={it.id}
                no={k + 1}
                item={it}
                value={ans[k]}
                reveal={!mock && pageChecked}
                onChange={(v) => setAns((a) => ({ ...a, [k]: v }))}
              />
            );
          })}
        </div>

        {mock ? (
          <div className="mt-5 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className="hsk-btn ghost w-full disabled:opacity-40" disabled={pi === 0} onClick={() => go(pi - 1)}>
                ← 이전
              </button>
              <button type="button" className="hsk-btn ghost w-full disabled:opacity-40" disabled={last} onClick={() => go(pi + 1)}>
                다음 →
              </button>
            </div>
            {confirmSubmit ? (
              <div className="rounded-xl2 border border-seal/40 bg-seal-soft p-3 text-[13px] text-ink">
                <p>
                  {answeredN < items.length ? (
                    <>
                      아직 <b>{items.length - answeredN}문항</b>을 비워 두었어요. 빈 문항은 틀린 것으로 채점돼요.
                    </>
                  ) : (
                    "모든 문항에 답했어요."
                  )}{" "}
                  제출하면 답을 고칠 수 없어요.
                </p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <button type="button" className="hsk-btn ghost w-full" onClick={() => setConfirmSubmit(false)}>
                    계속 풀기
                  </button>
                  <button
                    type="button"
                    className="hsk-btn w-full"
                    onClick={() => {
                      stopListening();
                      record(items.map((_, k) => k));
                      setSubmitted(true);
                      window.scrollTo(0, 0);
                    }}
                  >
                    제출하고 채점
                  </button>
                </div>
              </div>
            ) : (
              <button type="button" className={`hsk-btn w-full ${last ? "" : "ghost"}`} onClick={() => setConfirmSubmit(true)}>
                답안 제출하고 채점하기 ({answeredN}/{items.length})
              </button>
            )}
            <p className="text-center text-[11.5px] text-muted">모의고사는 제출하기 전까지 정답을 보여 주지 않아요.</p>
          </div>
        ) : pageChecked ? (
          <button type="button" className="hsk-btn mt-5 w-full" onClick={() => (last ? (stopListening(), setPi(pages.length)) : go(pi + 1))}>
            {last ? "결과 보기" : "다음"}
          </button>
        ) : (
          <button
            type="button"
            className="hsk-btn mt-5 w-full disabled:opacity-50"
            disabled={!pageFilled}
            onClick={() => {
              record(pageKs);
              setChecked((s) => new Set(s).add(pi));
            }}
          >
            {pageFilled ? (page.items.length > 1 ? `${page.items.length}문제 채점하기` : "채점하기") : `답을 모두 고르세요 (${pageKs.filter((k) => (ans[k] ?? "").trim()).length}/${pageKs.length})`}
          </button>
        )}
      </div>
    </div>
  );
}

/** 지문(독해) 또는 듣기 스크립트 */
function Stimulus({ item, showScript, hideAudio }: { item: QuizItem; showScript?: boolean; hideAudio?: boolean }) {
  return (
    <>
      {item.passage && <Rich html={item.passage} className="mb-3 select-text rounded-xl bg-surface-2 p-3 font-cn-sans text-[15px] leading-[1.9] text-ink" />}
      {item.mode === "listen" && item.audio && showScript && (
        <p lang="zh" className="mb-3 rounded-xl bg-surface-2 p-3 font-cn-sans text-[14px] leading-[1.85] text-ink">
          <span className="mr-2 rounded bg-surface px-1.5 py-0.5 font-sans text-[11px] font-bold text-muted">{hideAudio ? "스크립트" : "듣기 스크립트"}</span>
          {item.audio}
        </p>
      )}
    </>
  );
}

/** 한 문항 — 번호, 문제, 보기(또는 입력). reveal 이면 정답·내 답 색과 해설 */
function Question({ no, item, value, reveal, onChange }: { no: number; item: QuizItem; value: string | undefined; reveal: boolean; onChange: (v: string) => void }) {
  const open = isOpenUi(item);
  const ok = reveal && value != null && value !== "" && (open ? isRight(item, value) : value === item.o[item.a]);
  const sent = item.o.some((o) => o.replace(/<[^>]+>/g, "").length > 8);
  return (
    <div>
      <div className="mb-2 flex items-start gap-2">
        <span className="mt-0.5 flex h-6 min-w-6 flex-none items-center justify-center rounded-md bg-ink px-1 text-[12px] font-bold text-surface">{no}</span>
        <Rich html={qhtmlFor(item, escapeHtml)} className="font-cn-sans text-[16px] leading-[1.85] text-ink" />
      </div>
      {open ? (
        <AnswerInput item={item} value={value ?? ""} onChange={onChange} disabled={reveal} reveal={reveal} />
      ) : (
        <div className={`grid gap-2 ${sent ? "" : "sm:grid-cols-2"}`}>
          {item.o.map((op, k) => {
            const mine = value === op;
            const state = !reveal ? (mine ? "picked" : "") : k === item.a ? "correct" : mine ? "wrong" : "";
            return (
              <button
                key={k}
                type="button"
                disabled={reveal}
                aria-pressed={mine}
                onClick={() => onChange(op)}
                className={`flex items-start gap-2.5 rounded-xl2 border p-3 text-left transition-colors ${
                  state === "correct"
                    ? "border-jade bg-jade-soft"
                    : state === "wrong"
                      ? "border-seal bg-seal-soft"
                      : state === "picked"
                        ? "border-ink bg-surface-2"
                        : "border-hairline bg-surface hover:border-line2"
                } disabled:cursor-default`}
              >
                <span
                  className={`mt-0.5 flex h-6 w-6 flex-none items-center justify-center rounded-md text-[12px] font-bold ${
                    state === "correct" ? "bg-jade text-raise" : state === "wrong" ? "bg-seal text-seal-ink" : state === "picked" ? "bg-ink text-surface" : "bg-surface-2 text-bodytx"
                  }`}
                >
                  {state === "correct" ? <Check size={14} aria-hidden /> : state === "wrong" ? <X size={14} aria-hidden /> : "ABCD"[k]}
                </span>
                <span lang="zh" className="font-cn-sans text-[15px] leading-relaxed text-ink">
                  {op}
                </span>
              </button>
            );
          })}
        </div>
      )}
      {reveal && (
        <p className={`mt-2 rounded-xl p-3 text-[13.5px] leading-relaxed ${ok ? "bg-jade-soft" : "bg-seal-soft"} text-ink`}>
          <b>{ok ? "✔ 정답" : value ? "✘ 오답" : "✘ 안 풂"}</b>
          {!ok && !open && <> · 정답 {"ABCD"[item.a]}</>}
          {item.e ? <> · {item.e}</> : null}
        </p>
      )}
    </div>
  );
}

/** 번호 답안지 — 답한 문항·현재 화면·채점 결과 표시 */
function AnswerGrid({ n, state, current, onPick }: { n: number; state: (k: number) => "" | "done" | "ok" | "bad"; current?: number[]; onPick: (k: number) => void }) {
  return (
    <div className="flex flex-wrap gap-1">
      {Array.from({ length: n }, (_, k) => {
        const s = state(k);
        const cur = current?.includes(k);
        return (
          <button
            key={k}
            type="button"
            onClick={() => onPick(k)}
            aria-label={`${k + 1}번`}
            className={`h-7 w-7 rounded-md border text-[11.5px] font-bold tabular-nums ${
              s === "ok"
                ? "border-jade bg-jade text-raise"
                : s === "bad"
                  ? "border-seal bg-seal text-seal-ink"
                  : s === "done"
                    ? "border-ink bg-ink text-surface"
                    : "border-line2 bg-raise text-bodytx"
            } ${cur ? "ring-2 ring-gold ring-offset-1" : ""}`}
          >
            {k + 1}
          </button>
        );
      })}
    </div>
  );
}
