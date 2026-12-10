"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Loader2, Plus, RotateCcw, Volume2, X } from "lucide-react";
import { LEVEL_BADGE_MODES, QLABEL } from "@/lib/hsk-practice/constants";
import { escapeHtml, qhtmlFor, SENTENCE_MODES } from "@/lib/hsk-practice/quiz";
import { ttsSupported } from "@/lib/hsk-practice/tts";
import { playListening, stopListening } from "@/lib/hsk-practice/listen-audio";
import { todayStr } from "@/lib/hsk-practice/progress";
import { wordInfo, type WordSources } from "@/lib/hsk-practice/word-info";
import type { HskProgress, QuizItem, QuizMode } from "@/lib/hsk-practice/types";
import { Rich, SpeakButton } from "./ui";
import ResultSheet from "./ResultSheet";
import SendToProfessor from "./SendToProfessor";
import { useWhyWrong } from "./why-wrong";
import AnswerInput from "./AnswerInput";
import ReportProblem from "./ReportProblem";
import { isOpenUi, isRight } from "@/lib/hsk-practice/answer";
import { badge30, classify30 } from "@/lib/hsk-practice/exam30";
import { useRouteVisible } from "@/components/admin/FeatureGate";

// 한 문항씩 푸는 화면 — HSK 대비 사이트 문제 탭의 qcard.
// 답을 고르면 해설, 词语选择는 보기 뜻풀이(+단어장 담기), 듣기는 스크립트가 나온다.

type Update = (fn: (d: HskProgress) => void, activity?: { studied?: boolean; correct?: number }) => void;

interface Props {
  items: QuizItem[];
  title: string;
  progress: HskProgress;
  update: Update;
  words: WordSources;
  wordbook: { has: (h: string) => boolean; add: (w: { h: string; p?: string; k?: string }) => Promise<boolean> };
  onExit: () => void;
  onRetry: () => void;
}

function lastSolved(progress: HskProgress, id: string) {
  const r = progress.quiz.done[id];
  if (!r) return null;
  const d = new Date(`${r.d}T00:00:00`);
  const t = new Date();
  t.setHours(0, 0, 0, 0);
  const diff = Math.round((t.getTime() - d.getTime()) / 86_400_000);
  const when = diff <= 0 ? "오늘" : diff === 1 ? "어제" : `${diff}일 전`;
  return { text: `${when} 풀이 · ${r.ok ? "정답" : "오답"}`, ok: r.ok };
}

export default function QuizRunner({ items, title, progress, update, words, wordbook, onExit, onRetry }: Props) {
  const [i, setI] = useState(0);
  const can30 = useRouteVisible("/hsk30");
  const [picked, setPicked] = useState<number | null>(null);
  // 직접 쓰기·배열 유형의 답과 판정
  const [typed, setTyped] = useState("");
  const [res, setRes] = useState<{ chosen: string; ok: boolean } | null>(null);
  const whyWrong = useWhyWrong();
  const [score, setScore] = useState(0);
  const [wrong, setWrong] = useState<QuizItem[]>([]);
  const [added, setAdded] = useState<Set<string>>(new Set());
  // 듣기 음성 상태(성우 음성 생성 중 표시)
  const [audioState, setAudioState] = useState<"loading" | "playing" | "idle">("idle");
  // 문항별로 고른 보기(텍스트) — 결과지 PDF·교수님께 보내기에 쓴다
  const [log, setLog] = useState<{ item: QuizItem; chosen: string | null }[]>([]);
  const [showSheet, setShowSheet] = useState(false);
  const done = i >= items.length;
  const item = items[Math.min(i, items.length - 1)];
  const isWb = item.mode === "wbmean" || item.mode === "wbword" || item.mode === "wbfill";
  // 처음 열 때의 "이전 풀이" 표시는 고정(답하면서 바뀌지 않게)
  const prev = useMemo(() => (isWb ? null : lastSolved(progress, item.id)), [item.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // 듣기 문제는 열릴 때 자동 재생
  useEffect(() => {
    if (!done && item.mode === "listen" && item.audio) {
      const t = setTimeout(() => void playListening(item.audio!, setAudioState), 350);
      return () => {
        clearTimeout(t);
        stopListening();
      };
    }
  }, [i, done, item]);

  if (done) {
    const n = items.length;
    // 단어장 퀴즈 문항은 문제은행에 없어 교수님께 보낼 수 없다
    const bankLog = log.filter((r) => !String(r.item.mode).startsWith("wb"));
    const sendAnswers = bankLog.map((r) => ({ id: r.item.id, chosen: r.chosen }));
    // 자율 연습 유형(기말고사 연습)만 푼 결과는 교수님께 보내는 버튼을 숨긴다
    const selfStudyOnly = bankLog.length > 0 && bankLog.every((r) => r.item.mode === "final");
    const today = new Date();
    const sheetTitle = `${title} (${today.getMonth() + 1}/${today.getDate()})`;
    if (showSheet) {
      return (
        <ResultSheet
          title={sheetTitle}
          meta={[`날짜: ${today.toLocaleDateString("ko-KR")}`, `문항 수: ${log.length}`]}
          rows={log}
          onBack={() => setShowSheet(false)}
          backLabel="← 결과로"
          actions={selfStudyOnly ? undefined : <SendToProfessor title={sheetTitle} answers={sendAnswers} />}
        />
      );
    }
    return (
      <div className="hsk-card p-5">
        <p className="hsk-eyebrow">결과</p>
        <p className="mt-1 font-serif text-ink">
          <span className="text-[40px] font-semibold text-seal">{score}</span>
          <span className="ml-1 text-bodytx">/ {n} 정답</span>
        </p>
        <div className="hsk-progress my-3">
          <i style={{ width: `${(score / n) * 100}%` }} />
        </div>
        {wrong.length ? (
          <>
            <h3 className="mb-2 mt-4 font-sans text-sm font-bold text-ink">다시 볼 문제</h3>
            <ul className="space-y-2">
              {wrong.map((w) => (
                <li key={w.id} className="rounded-xl border border-hairline bg-surface-2 p-3 text-[13.5px]">
                  <Rich html={qhtmlFor(w, escapeHtml)} className="font-cn-sans" />
                  <p className="mt-1 font-bold text-ink">
                    정답: {"ABCD"[w.a]}. <span lang="zh">{w.o[w.a]}</span>
                  </p>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="mt-3 text-sm text-bodytx">전부 맞혔어요. 훌륭합니다! 🎉</p>
        )}
        <div className="mt-5 grid gap-2 sm:grid-cols-2">
          <button type="button" className="hsk-btn w-full" onClick={() => setShowSheet(true)}>
            📄 풀이 결과지 (PDF)
          </button>
          {!selfStudyOnly && <SendToProfessor title={sheetTitle} answers={sendAnswers} />}
        </div>
        {bankLog.length < log.length && (
          <p className="mt-1.5 text-[11.5px] text-muted">단어장 퀴즈 문항은 교수님께 보내는 풀이에서 빠져요.</p>
        )}
        <button type="button" className="hsk-btn ghost mt-2 w-full" onClick={onExit}>
          다른 유형 풀기
        </button>
        <button type="button" className="hsk-btn ghost mt-2 w-full" onClick={onRetry}>
          같은 유형 다시
        </button>
      </div>
    );
  }

  const answer = (k: number) => {
    if (res) return;
    setPicked(k);
    record(item.o[k] ?? "", k === item.a);
  };
  const submitTyped = () => {
    if (res || !typed.trim()) return;
    record(typed.trim(), isRight(item, typed.trim()));
  };
  const record = (chosen: string, ok: boolean) => {
    setRes({ chosen, ok });
    setLog((l) => [...l, { item, chosen }]);
    if (ok) setScore((s) => s + 1);
    else setWrong((w) => [...w, item]);
    update(
      (p) => {
        const mode = item.mode;
        if (!isWb) {
          const st = p.quiz.stats[mode] || (p.quiz.stats[mode] = { seen: 0, correct: 0 });
          st.seen++;
          if (ok) {
            st.correct++;
            delete p.quiz.wrong[item.id];
          } else {
            const w = p.quiz.wrong[item.id] || { mode: mode as QuizMode, n: 0, ts: "", q: "", o: [], a: 0, e: "" };
            Object.assign(w, {
              mode,
              n: (w.n || 0) + 1,
              ts: todayStr(),
              q: item.q,
              o: item.o,
              a: item.a,
              e: item.e,
              src: item.src,
              ...(item.passage ? { passage: item.passage } : {}),
              ...(item.audio ? { audio: item.audio } : {}),
              ...(item.orig ? { orig: 1 as const } : {}),
              ...(item.ui ? { ui: item.ui, tk: item.tk, acc: item.acc } : {}),
            });
            p.quiz.wrong[item.id] = w;
          }
          p.quiz.done[item.id] = { d: todayStr(), ok };
        }
        const day = p.daily[todayStr()] || (p.daily[todayStr()] = { n: 0, r: 0 });
        day.q = (day.q || 0) + 1;
        if (ok) day.qc = (day.qc || 0) + 1;
      },
      ok ? { correct: 1 } : undefined,
    );
  };

  const addWord = async (h: string) => {
    const w = wordInfo(words, h);
    if (await wordbook.add({ h, p: w.p, k: w.k })) setAdded((s) => new Set(s).add(h));
  };

  const n = items.length;
  // 보어 유형처럼 단어·문장 보기가 섞인 유형은 보기 길이로 판단
  const sent = SENTENCE_MODES.has(item.mode) || item.o.some((o) => o.replace(/<[^>]+>/g, "").length > 8);
  const answered = res !== null;
  const open = isOpenUi(item);
  // HSK 3.0 파트 표시 — 3.0 시범 기능(/hsk30)이 보이는 사람에게만
  const show30 = can30;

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
        <i style={{ width: `${(i / n) * 100}%` }} />
      </div>
      <div className="hsk-card p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[12px] font-semibold text-muted">
          <span className="flex flex-wrap items-center gap-1.5">
            {item.orig && <span className="rounded-md bg-jade-soft px-1.5 py-0.5 text-jade">오리지널</span>}
            <span>{QLABEL[item.mode] || title}</span>
            {LEVEL_BADGE_MODES.includes(item.mode as QuizMode) && item.lv && <span>· HSK {item.lv}급</span>}
            {item.src && <span>· {item.src}</span>}
            {show30 && <Badge30 item={item} />}
            {item.review && <span className="text-seal">· 🔁 복습</span>}
          </span>
          <span className="flex flex-wrap items-center gap-2">
            {prev && <span className={prev.ok ? "text-jade" : "text-seal"}>🕘 {prev.text}</span>}
            <span className="font-mono">
              {i + 1} / {n} · 점수 {score}
            </span>
          </span>
          {/* key: 다음 문제로 넘어가면 입력창을 새로 */}
          <ReportProblem key={item.id} item={item} chosen={res?.chosen ?? null} />
        </div>

        {item.mode === "listen" && (
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <button type="button" className="hsk-btn inline-flex items-center gap-1.5 px-4 py-2.5" onClick={() => item.audio && void playListening(item.audio, setAudioState)}>
              {audioState === "loading" ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Volume2 size={16} aria-hidden />}
              {audioState === "loading" ? "음성 만드는 중…" : "다시 듣기"}
            </button>
            <span className="text-[12px] text-muted">
              {audioState === "loading"
                ? "성우 음성을 만드는 중이에요(처음 한 번 2~5초)."
                : ttsSupported()
                  ? "문장을 듣고 알맞은 답을 고르세요."
                  : "이 브라우저는 음성 합성을 지원하지 않아 아래 스크립트를 읽고 푸세요."}
            </span>
            {!ttsSupported() && (
              <p lang="zh" className="w-full rounded-xl bg-surface-2 p-3 font-cn-sans text-[14px] text-ink">
                {item.audio}
              </p>
            )}
          </div>
        )}

        {item.passage && (
          <Rich html={item.passage} className="mb-3 select-text rounded-xl bg-surface-2 p-3 font-cn-sans text-[15px] leading-[1.9] text-ink" />
        )}

        <Rich html={qhtmlFor(item, escapeHtml)} className="mb-3 font-cn-sans text-[16px] leading-[1.85] text-ink" />

        {open ? (
          <div className="space-y-2">
            <AnswerInput item={item} value={answered ? res!.chosen : typed} onChange={setTyped} disabled={answered} reveal={answered} />
            {!answered && (
              <button type="button" onClick={submitTyped} disabled={!typed.trim()} className="hsk-btn ghost w-full disabled:opacity-50">
                확인
              </button>
            )}
          </div>
        ) : (
        <div className={`grid gap-2 ${sent ? "" : item.ui === "ox" ? "grid-cols-2" : "sm:grid-cols-2"}`}>
          {item.o.map((op, k) => {
            const state = !answered ? "" : k === item.a ? "correct" : k === picked ? "wrong" : "";
            return (
              <button
                key={k}
                type="button"
                disabled={answered}
                onClick={() => answer(k)}
                className={`flex items-start gap-2.5 rounded-xl2 border p-3 text-left transition-colors ${
                  state === "correct"
                    ? "border-jade bg-jade-soft"
                    : state === "wrong"
                      ? "border-seal bg-seal-soft"
                      : "border-hairline bg-surface hover:border-line2"
                } disabled:cursor-default`}
              >
                <span
                  className={`mt-0.5 flex h-6 w-6 flex-none items-center justify-center rounded-md text-[12px] font-bold ${
                    state === "correct" ? "bg-jade text-raise" : state === "wrong" ? "bg-seal text-seal-ink" : "bg-surface-2 text-bodytx"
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

        {answered && (
          <div className="mt-4 space-y-3">
            <p className={`rounded-xl p-3 text-[13.5px] leading-relaxed ${res!.ok ? "bg-jade-soft" : "bg-seal-soft"} text-ink`}>
              <b>{res!.ok ? "✔ 정답" : "✘ 오답"}</b> · {item.e}
            </p>
            {!open && picked !== null && picked !== item.a && whyWrong(item.o[item.a], item.o[picked]) && (
              <p className="rounded-xl border border-seal/30 bg-surface p-3 text-[13px] leading-relaxed text-ink">
                <b className="text-seal">내가 고른 {"ABCD"[picked]}이(가) 틀린 이유</b> · {whyWrong(item.o[item.a], item.o[picked])}
              </p>
            )}
            {item.mode === "listen" && item.audio && ttsSupported() && (
              <p lang="zh" className="rounded-xl bg-surface-2 p-3 font-cn-sans text-[14px] text-ink">
                <span className="mr-2 rounded bg-surface px-1.5 py-0.5 font-sans text-[11px] font-bold text-muted">스크립트</span>
                {item.audio}
              </p>
            )}
            {item.mode === "fill" && (
              <div className="rounded-xl border border-hairline">
                <p className="border-b border-hairline px-3 py-2 text-[12px] font-bold text-muted">보기 뜻풀이</p>
                {item.o.map((op, k) => {
                  const w = wordInfo(words, op);
                  const inWb = wordbook.has(op) || added.has(op);
                  return (
                    <div key={k} className={`flex flex-wrap items-center gap-2 px-3 py-2 text-[13.5px] ${k === item.a ? "bg-jade-soft/60" : ""}`}>
                      <SpeakButton text={op} label="" small />
                      <span lang="zh" className="font-cn-sans font-semibold text-ink">
                        {op}
                      </span>
                      {w.p && <span className="hsk-pinyin text-[13px]">{w.p}</span>}
                      <span className="min-w-0 flex-1 text-bodytx">{w.k || "—"}</span>
                      <button
                        type="button"
                        disabled={inWb}
                        onClick={() => void addWord(op)}
                        className="inline-flex items-center gap-0.5 rounded-lg border border-line2 bg-raise px-2 py-0.5 text-[12px] font-semibold text-bodytx disabled:opacity-50"
                      >
                        {inWb ? "담김" : (<><Plus size={12} aria-hidden />단어장</>)}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
            {!isWb && (
              // 담기 팝업은 사이트 공통(SelectionWordbook)이 띄운다 — 여기선 안내만
              <p className="text-[12px] text-muted">
                📝 지문·보기에서 단어를 <b>드래그</b>(모바일은 길게 눌러 선택)하면 내 단어장에 담을 수 있어요.
              </p>
            )}
          </div>
        )}

        <button
          type="button"
          className="hsk-btn mt-4 w-full"
          disabled={!answered}
          onClick={() => {
            setI(i + 1);
            setPicked(null);
            setRes(null);
            setTyped("");
          }}
        >
          {i + 1 === n ? "결과 보기" : "다음 문제"}
        </button>
      </div>
      {item.review && (
        <p className="mt-2 flex items-center justify-center gap-1 text-[12px] text-muted">
          <RotateCcw size={12} aria-hidden /> 지난번에 틀린 문제예요. 맞히면 복습 목록에서 빠져요.
        </p>
      )}
    </div>
  );
}

/** 이 문항이 HSK 3.0 시험지의 어느 파트인지(수업 문법 유형은 표시 안 함) */
function Badge30({ item }: { item: QuizItem }) {
  const t = classify30(item.mode, item);
  const text = badge30(t);
  if (!text) return null;
  const cls = t.fit === "fit" ? "bg-ink text-surface" : t.fit === "near" ? "bg-surface-2 text-ink" : "bg-seal-soft text-ink";
  return (
    <span className={`rounded-md px-1.5 py-0.5 ${cls}`} title={t.note}>
      {text}
      {t.past20 && t.fit !== "old" && " · 2.0 기출"}
    </span>
  );
}
