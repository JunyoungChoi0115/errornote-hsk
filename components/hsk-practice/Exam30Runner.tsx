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
import { classify30, PART30, SEC30_KO, type PartKey, type Section30 } from "@/lib/hsk-practice/exam30";
import type { HskProgress, QuizItem, QuizMode } from "@/lib/hsk-practice/types";
import { Rich } from "./ui";
import AnswerInput from "./AnswerInput";
import ResultSheet from "./ResultSheet";
import SendToProfessor from "./SendToProfessor";
import { EssayFeedback, ScoreCard, WritingPaper, type Lv } from "./Hsk30Writing";
import { checkEssay, hanCount } from "./essay-check";
import { WRITING_MIN, WRITING_QNO, WRITING_TASKS, type AppTask, type PicStory } from "./hsk30-writing";

type Update = (fn: (d: HskProgress) => void, activity?: { studied?: boolean; correct?: number }) => void;

interface Props {
  items: QuizItem[];
  title: string;
  mock: boolean;
  /** 모의고사 급수(쓰기 문항·채점에 씀) */
  lv?: Lv;
  /** 모의고사 쓰기 문항(마지막 영역) */
  writing?: { which: 0 | 1; item: unknown }[];
  /** 모의고사 영역별 제한 시간(분) — 주면 타이머가 켜지고 영역을 순서대로만 푼다 */
  minutes?: Record<Section30, number>;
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
  /** 쓰기 화면이면 writing 번호 */
  w?: number;
}
const secOf = (pg: Page): Section30 => (pg.w != null ? "write" : pg.items[0]?.mode === "listen" ? "listen" : "read");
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

export default function Exam30Runner({ items: raw, title, mock, lv = "5", writing = [], minutes, progress, update, onExit, onRetry }: Props) {
  const items = useMemo(() => raw.map(strip), [raw]);
  const pages = useMemo<Page[]>(() => [...pagesOf(items), ...writing.map((_, w) => ({ start: items.length, items: [], w }))], [items, writing]);
  const secs = useMemo(() => [...new Set(pages.map(secOf))], [pages]);
  const timed = mock && !!minutes;
  const [pi, setPi] = useState(0);
  /** 문항 번호(0부터) → 고른 답(보기 글자 또는 입력한 답) */
  const [ans, setAns] = useState<Record<number, string>>({});
  /** 모의고사 쓰기 답안 */
  const [essays, setEssays] = useState<Record<number, string>>({});
  /** 파트 연습: 채점한 화면 */
  const [checked, setChecked] = useState<Set<number>>(new Set());
  const [submitted, setSubmitted] = useState(false);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [confirmNext, setConfirmNext] = useState(false);
  const [showSheet, setShowSheet] = useState(false);
  const [audioState, setAudioState] = useState<"loading" | "playing" | "idle">("idle");
  /** 모의고사: 녹음을 한 번 튼 화면(실제 시험처럼 다시 듣기 없음) */
  const [played, setPlayed] = useState<Set<number>>(new Set());
  // ── 타이머(모의고사): 영역(듣기→독해→쓰기)마다 제한 시간, 끝나면 다음 영역으로 넘어가고 돌아갈 수 없음 ──
  const [si, setSi] = useState(0);
  const [left, setLeft] = useState(0);
  const [expired, setExpired] = useState(0);
  const [notice, setNotice] = useState("");
  const [used, setUsed] = useState<Partial<Record<Section30, number>>>({});
  const deadline = useRef(0);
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
  const head: QuizItem | undefined = page.items[0];
  const done = mock ? submitted : pi >= pages.length;
  const pageChecked = checked.has(pi);
  const curSec = secs[Math.min(si, secs.length - 1)];
  const secPages = pages.map((pg, k) => (secOf(pg) === curSec ? k : -1)).filter((k) => k >= 0);

  useEffect(() => {
    if (!timed || done) return;
    const sec = secs[si];
    const total = (minutes?.[sec] ?? 0) * 60;
    deadline.current = Date.now() + total * 1000;
    setLeft(total);
    const id = setInterval(() => {
      const l = Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000));
      setLeft(l);
      if (l <= 0) {
        clearInterval(id);
        setExpired((n) => n + 1);
      }
    }, 500);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [si, timed, done]);

  // 듣기 화면은 열릴 때 한 번 자동 재생(모의고사는 이미 들은 화면이면 다시 틀지 않음)
  useEffect(() => {
    if (!done && head?.mode === "listen" && head.audio && !(mock && played.has(pi))) {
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
    if (!ks.length) return;
    update(
      (p) => {
        for (const k of ks) {
          const item = items[k];
          const ok = okAt(k);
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
  };

  const pageKs = page.items.map((_, j) => page.start + j);
  const pageFilled = pageKs.every((k) => (ans[k] ?? "").trim() !== "");
  const answeredN = items.filter((_, k) => (ans[k] ?? "").trim() !== "").length;
  const writtenN = writing.filter((_, w) => hanCount(essays[w] ?? "") > 0).length;

  const go = (to: number) => {
    stopListening();
    setNotice("");
    setConfirmNext(false);
    setPi(Math.max(0, Math.min(pages.length - 1, to)));
    window.scrollTo(0, 0);
  };
  const markUsed = () => {
    if (!timed) return;
    const total = (minutes?.[curSec] ?? 0) * 60;
    setUsed((u) => ({ ...u, [curSec]: Math.min(total, total - left) }));
  };
  const toSection = (next: number, auto: boolean) => {
    markUsed();
    stopListening();
    setConfirmNext(false);
    setSi(next);
    setPi(pages.findIndex((pg) => secOf(pg) === secs[next]));
    setNotice(auto ? `${SEC30_KO[curSec]} 시간이 끝나 ${SEC30_KO[secs[next]]} 영역으로 넘어왔어요. 앞 영역으로는 돌아갈 수 없어요.` : "");
    window.scrollTo(0, 0);
  };
  const submit = () => {
    markUsed();
    stopListening();
    record(items.map((_, k) => k));
    setSubmitted(true);
    window.scrollTo(0, 0);
  };
  // 영역 시간이 끝나면 — 다음 영역으로, 마지막 영역이면 자동 제출(최신 답으로)
  useEffect(() => {
    if (!expired || done) return;
    if (si < secs.length - 1) toSection(si + 1, true);
    else submit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expired]);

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
    const fmt = (sec: number) => `${Math.floor(sec / 60)}분 ${String(sec % 60).padStart(2, "0")}초`;
    return (
      <div className="space-y-3">
        <div className="hsk-card p-5">
          <p className="hsk-eyebrow">{mock ? "모의고사 채점 결과" : "결과"}</p>
          <p className="mt-1 font-serif text-ink">
            <span className="text-[40px] font-semibold text-seal">{score}</span>
            <span className="ml-1 text-bodytx">/ {items.length} 정답{writing.length ? " (듣기·독해)" : ""}</span>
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
              {writing.map((wt, w) => (
                <li key={`w${w}`} className="flex items-center justify-between rounded-lg bg-surface-2 px-3 py-1.5 text-[13px]">
                  <span className="font-semibold text-ink">쓰기 {wt.which + 1}부분</span>
                  <span className="tabular-nums text-bodytx">
                    {hanCount(essays[w] ?? "")} / {WRITING_MIN[lv][wt.which]}자
                  </span>
                </li>
              ))}
            </ul>
          )}
          {timed && (
            <p className="mt-3 text-[12.5px] text-bodytx">
              사용 시간 ·{" "}
              {secs
                .map((sec) => `${SEC30_KO[sec]} ${fmt(used[sec] ?? 0)} / ${minutes![sec]}분`)
                .join("  ·  ")}
            </p>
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
        {mock && items.length > 0 && (
          <div className="hsk-card p-4 sm:p-5">
            <h3 className="mb-1 font-sans text-sm font-bold text-ink">문항별 정답·해설</h3>
            <AnswerGrid n={items.length} state={(k) => (okAt(k) ? "ok" : "bad")} onPick={(k) => document.getElementById(`r30-${k}`)?.scrollIntoView({ behavior: "smooth", block: "start" })} />
            <div className="mt-3 space-y-4">
              {pages
                .filter((pg) => pg.w == null)
                .map((pg, pj) => (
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
        {writing.map((wt, w) => (
          <WritingResult key={w} lv={lv} which={wt.which} item={wt.item} text={essays[w] ?? ""} />
        ))}
      </div>
    );
  }

  const inSec = (k: number) => !timed || secPages.includes(k);
  const secFirst = timed ? pi === secPages[0] : pi === 0;
  const secLast = timed ? pi === secPages[secPages.length - 1] : pi === pages.length - 1;
  const last = pi === pages.length - 1;
  const hasNextSec = timed && si < secs.length - 1;
  const mm = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
  const pageOfItem = (k: number) => pages.findIndex((pg) => pg.w == null && k >= pg.start && k < pg.start + pg.items.length);
  return (
    <div>
      <button
        type="button"
        onClick={onExit}
        className="mb-3 rounded-lg border border-line2 bg-raise px-2.5 py-1 text-[12px] font-semibold text-bodytx hover:text-ink"
      >
        ← 유형 선택으로
      </button>
      {timed && (
        <div className="sticky top-2 z-20 mb-3 rounded-xl2 border border-line2 bg-raise/95 px-3 py-2 shadow-sm backdrop-blur" role="timer" aria-live="off">
          <div className="flex items-center gap-3">
            <span className="text-[13px] font-bold text-ink">⏱ {SEC30_KO[curSec]}</span>
            <span className={`font-mono text-[20px] font-bold tabular-nums ${left <= 60 ? "text-seal" : left <= 300 ? "text-gold-dark" : "text-ink"}`}>{mm}</span>
            <span className="ml-auto flex flex-wrap justify-end gap-1">
              {secs.map((sec, j) => (
                <span
                  key={sec}
                  className={`rounded-full px-2 py-0.5 text-[11.5px] font-semibold ${j === si ? "bg-ink text-surface" : j < si ? "bg-surface-2 text-muted line-through" : "bg-surface-2 text-bodytx"}`}
                >
                  {SEC30_KO[sec]} {minutes![sec]}분
                </span>
              ))}
            </span>
          </div>
          <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-surface-2" aria-hidden>
            <div
              className={`h-full rounded-full ${left <= 60 ? "bg-seal" : "bg-jade"}`}
              style={{ width: `${(left / Math.max(1, (minutes![curSec] ?? 1) * 60)) * 100}%` }}
            />
          </div>
          {left > 0 && left <= 60 && <p className="mt-1 text-[12px] font-semibold text-seal">1분 남았어요 — 시간이 끝나면 {hasNextSec ? "다음 영역으로 넘어가요" : "자동으로 제출돼요"}.</p>}
        </div>
      )}
      {notice && <p className="mb-3 rounded-xl2 bg-gold/25 px-3 py-2 text-[13px] font-semibold text-ink">{notice}</p>}
      {mock && items.length > 0 && (
        <div className="hsk-card mb-3 p-3">
          <div className="mb-1.5 flex items-center justify-between text-[12px] font-semibold text-muted">
            <span>답안지 · {timed ? "지금 영역의 번호를 누르면 그 문제로 가요" : "번호를 누르면 그 문제로 가요"}</span>
            <span className="tabular-nums">
              {answeredN} / {items.length} 답함{writing.length ? ` · 쓰기 ${writtenN}/${writing.length}` : ""}
            </span>
          </div>
          <AnswerGrid
            n={items.length}
            current={pageKs}
            state={(k) => ((ans[k] ?? "").trim() ? "done" : "")}
            disabled={(k) => !inSec(pageOfItem(k))}
            onPick={(k) => go(pageOfItem(k))}
          />
          {writing.length > 0 && (
            <div className="mt-1.5 flex gap-1">
              {writing.map((wt, w) => {
                const k = pages.findIndex((pg) => pg.w === w);
                return (
                  <button
                    key={w}
                    type="button"
                    disabled={!inSec(k)}
                    onClick={() => go(k)}
                    className={`h-7 rounded-md border px-2 text-[11.5px] font-bold disabled:opacity-35 ${hanCount(essays[w] ?? "") ? "border-ink bg-ink text-surface" : "border-line2 bg-raise text-bodytx"} ${pi === k ? "ring-2 ring-gold ring-offset-1" : ""}`}
                  >
                    쓰기 {WRITING_QNO[lv][wt.which]}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
      <div className="hsk-card p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[12px] font-semibold text-muted">
          <span>{title}</span>
          <span className="font-mono">
            {page.w != null
              ? `쓰기 ${page.w + 1} / ${writing.length}`
              : `${page.items.length > 1 ? `${page.start + 1}–${page.start + page.items.length}` : page.start + 1} / ${items.length}`}
          </span>
        </div>
        {page.w != null ? (
          <WritingAnswer
            lv={lv}
            which={writing[page.w].which}
            item={writing[page.w].item}
            value={essays[page.w] ?? ""}
            onChange={(v) => setEssays((e) => ({ ...e, [page.w!]: v }))}
          />
        ) : (
          <>
            {head?.mode === "listen" && head.audio && (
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
            {head && <Stimulus item={head} showScript={(!mock && pageChecked) || !ttsSupported()} hideAudio />}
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
          </>
        )}

        {mock ? (
          <div className="mt-5 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className="hsk-btn ghost w-full disabled:opacity-40" disabled={secFirst} onClick={() => go(pi - 1)}>
                ← 이전
              </button>
              <button type="button" className="hsk-btn ghost w-full disabled:opacity-40" disabled={secLast} onClick={() => go(pi + 1)}>
                다음 →
              </button>
            </div>
            {secLast && hasNextSec && !confirmSubmit && (
              confirmNext ? (
                <div className="rounded-xl2 border border-line2 bg-surface-2 p-3 text-[13px] text-ink">
                  <p>
                    {SEC30_KO[secs[si + 1]]}(으)로 넘어가면 {SEC30_KO[curSec]} 문제로 돌아올 수 없고, 남은 <b>{mm}</b>는 없어져요.
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <button type="button" className="hsk-btn ghost w-full" onClick={() => setConfirmNext(false)}>
                      계속 풀기
                    </button>
                    <button type="button" className="hsk-btn w-full" onClick={() => toSection(si + 1, false)}>
                      넘어가기
                    </button>
                  </div>
                </div>
              ) : (
                <button type="button" className="hsk-btn w-full" onClick={() => setConfirmNext(true)}>
                  {SEC30_KO[secs[si + 1]]} 영역으로 넘어가기 →
                </button>
              )
            )}
            {confirmSubmit ? (
              <div className="rounded-xl2 border border-seal/40 bg-seal-soft p-3 text-[13px] text-ink">
                <p>
                  {answeredN < items.length && (
                    <>
                      아직 <b>{items.length - answeredN}문항</b>을 비워 두었어요(틀린 것으로 채점돼요).{" "}
                    </>
                  )}
                  {writtenN < writing.length && (
                    <>
                      쓰기 <b>{writing.length - writtenN}문항</b>을 쓰지 않았어요.{" "}
                    </>
                  )}
                  {hasNextSec && <>남은 영역({secs.slice(si + 1).map((x) => SEC30_KO[x]).join("·")})도 풀지 않고 끝내요. </>}
                  제출하면 답을 고칠 수 없어요.
                </p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <button type="button" className="hsk-btn ghost w-full" onClick={() => setConfirmSubmit(false)}>
                    계속 풀기
                  </button>
                  <button type="button" className="hsk-btn w-full" onClick={submit}>
                    제출하고 채점
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                className={`hsk-btn w-full ${last ? "" : "ghost"}`}
                onClick={() => {
                  setConfirmNext(false);
                  setConfirmSubmit(true);
                }}
              >
                {hasNextSec ? "여기서 끝내고 제출하기" : "답안 제출하고 채점하기"} ({answeredN}/{items.length}
                {writing.length ? ` · 쓰기 ${writtenN}/${writing.length}` : ""})
              </button>
            )}
            <p className="text-center text-[11.5px] text-muted">
              모의고사는 제출하기 전까지 정답을 보여 주지 않아요.{timed ? " 영역 시간이 끝나면 자동으로 다음 영역으로 넘어가요." : ""}
            </p>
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

/** 모의고사 쓰기 답안 칸 — 시험 중에는 검사·첨삭 없이 글자 수만 */
function WritingAnswer({ lv, which, item, value, onChange }: { lv: Lv; which: 0 | 1; item: unknown; value: string; onChange: (v: string) => void }) {
  const n = hanCount(value);
  const target = WRITING_MIN[lv][which];
  return (
    <div>
      <WritingPaper lv={lv} which={which} item={item} />
      <textarea
        lang="zh"
        aria-label="작문"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={which === 0 ? 7 : 10}
        placeholder="여기에 중국어로 써 보세요. 검사·첨삭은 제출한 뒤에 나와요."
        className="mt-3 w-full rounded-xl2 border border-line2 bg-raise px-3 py-2.5 font-cn-sans text-[15px] text-ink outline-none focus:border-focus"
      />
      <div className="mt-2 flex items-center gap-3">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2" aria-hidden>
          <div className={`h-full rounded-full ${n >= target ? "bg-jade" : "bg-gold"}`} style={{ width: `${Math.min(100, (n / target) * 100)}%` }} />
        </div>
        <span className="text-[12.5px] font-semibold tabular-nums text-ink">
          {n} / {target}자
        </span>
      </div>
    </div>
  );
}

/** 제출 뒤 쓰기 결과 — 문제·내 글·자동 첨삭(5급은 예상 점수도) */
function WritingResult({ lv, which, item, text }: { lv: Lv; which: 0 | 1; item: unknown; text: string }) {
  const task = WRITING_TASKS[lv][which];
  const target = WRITING_MIN[lv][which];
  const res = text.trim() ? checkEssay(lv, which, item as PicStory | AppTask | string, text, target, task.tips) : null;
  return (
    <div className="hsk-card p-4 sm:p-5">
      <h3 className="mb-2 font-sans text-sm font-bold text-ink">
        쓰기 {which + 1}부분 · {task.kind}
      </h3>
      <WritingPaper lv={lv} which={which} item={item} />
      {res ? (
        <>
          <p className="mt-3 text-[12px] font-bold text-muted">내 답안 · {res.count}자</p>
          <p lang="zh" className="mt-1 whitespace-pre-wrap rounded-xl2 border border-line2 bg-raise p-3 font-cn-sans text-[15px] leading-8 text-ink">
            {text}
          </p>
          <ul className="mt-3 space-y-1.5 text-[12.5px]">
            {res.checks.map((c, i) => (
              <li key={i} className="flex gap-2">
                <span className={`w-4 flex-none font-bold ${c.ok ? "text-jade" : "text-seal"}`}>{c.ok ? "✓" : "✗"}</span>
                <span className="min-w-0">
                  <span className="text-ink">{c.tip}</span>
                  {c.note && <span className="block text-muted">{c.note}</span>}
                </span>
              </li>
            ))}
          </ul>
          {lv === "5" && <ScoreCard part={which} item={item} text={text} res={res} />}
          <EssayFeedback text={text} res={res} target={target} />
        </>
      ) : (
        <p className="mt-3 rounded-xl2 bg-seal-soft p-3 text-[13px] text-ink">쓰지 않았어요. 쓰기 영역은 0점으로 볼 수 있어요.</p>
      )}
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
function AnswerGrid({
  n,
  state,
  current,
  disabled,
  onPick,
}: {
  n: number;
  state: (k: number) => "" | "done" | "ok" | "bad";
  current?: number[];
  disabled?: (k: number) => boolean;
  onPick: (k: number) => void;
}) {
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
            disabled={disabled?.(k)}
            aria-label={`${k + 1}번`}
            className={`h-7 w-7 rounded-md border text-[11.5px] font-bold tabular-nums ${
              s === "ok"
                ? "border-jade bg-jade text-raise"
                : s === "bad"
                  ? "border-seal bg-seal text-seal-ink"
                  : s === "done"
                    ? "border-ink bg-ink text-surface"
                    : "border-line2 bg-raise text-bodytx"
            } ${cur ? "ring-2 ring-gold ring-offset-1" : ""} disabled:opacity-35`}
          >
            {k + 1}
          </button>
        );
      })}
    </div>
  );
}
