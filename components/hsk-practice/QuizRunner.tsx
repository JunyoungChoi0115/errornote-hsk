"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Plus, RotateCcw, Volume2, X } from "lucide-react";
import { LEVEL_BADGE_MODES, QLABEL } from "@/lib/hsk-practice/constants";
import { escapeHtml, qhtmlFor, SENTENCE_MODES } from "@/lib/hsk-practice/quiz";
import { speak, ttsSupported } from "@/lib/hsk-practice/tts";
import { todayStr } from "@/lib/hsk-practice/progress";
import { wordInfo, type WordSources } from "@/lib/hsk-practice/word-info";
import type { HskProgress, QuizItem, QuizMode } from "@/lib/hsk-practice/types";
import { Rich, SpeakButton } from "./ui";
import ResultSheet from "./ResultSheet";
import SendToProfessor from "./SendToProfessor";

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
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [wrong, setWrong] = useState<QuizItem[]>([]);
  const [added, setAdded] = useState<Set<string>>(new Set());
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
    if (!done && item.mode === "listen" && item.audio && ttsSupported()) {
      const t = setTimeout(() => speak(item.audio!), 350);
      return () => clearTimeout(t);
    }
  }, [i, done, item]);

  if (done) {
    const n = items.length;
    // 단어장 퀴즈 문항은 문제은행에 없어 교수님께 보낼 수 없다
    const bankLog = log.filter((r) => !String(r.item.mode).startsWith("wb"));
    const sendAnswers = bankLog.map((r) => ({ id: r.item.id, chosen: r.chosen }));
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
          actions={<SendToProfessor title={sheetTitle} answers={sendAnswers} />}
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
          <SendToProfessor title={sheetTitle} answers={sendAnswers} />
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
    if (picked !== null) return;
    setPicked(k);
    setLog((l) => [...l, { item, chosen: item.o[k] ?? null }]);
    const ok = k === item.a;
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
  const sent = SENTENCE_MODES.has(item.mode);
  const answered = picked !== null;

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
            {item.review && <span className="text-seal">· 🔁 복습</span>}
          </span>
          <span className="flex flex-wrap items-center gap-2">
            {prev && <span className={prev.ok ? "text-jade" : "text-seal"}>🕘 {prev.text}</span>}
            <span className="font-mono">
              {i + 1} / {n} · 점수 {score}
            </span>
          </span>
        </div>

        {item.mode === "listen" && (
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <button type="button" className="hsk-btn inline-flex items-center gap-1.5 px-4 py-2.5" onClick={() => item.audio && speak(item.audio)}>
              <Volume2 size={16} aria-hidden /> 다시 듣기
            </button>
            <span className="text-[12px] text-muted">
              {ttsSupported() ? "문장을 듣고 알맞은 답을 고르세요." : "이 브라우저는 음성 합성을 지원하지 않아 아래 스크립트를 읽고 푸세요."}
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

        <div className={`grid gap-2 ${sent ? "" : "sm:grid-cols-2"}`}>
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

        {answered && (
          <div className="mt-4 space-y-3">
            <p className={`rounded-xl p-3 text-[13.5px] leading-relaxed ${picked === item.a ? "bg-jade-soft" : "bg-seal-soft"} text-ink`}>
              <b>{picked === item.a ? "✔ 정답" : "✘ 오답"}</b> · {item.e}
            </p>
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
            {!isWb && <WordPicker words={words} wordbook={wordbook} />}
          </div>
        )}

        <button
          type="button"
          className="hsk-btn mt-4 w-full"
          disabled={!answered}
          onClick={() => {
            setI(i + 1);
            setPicked(null);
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

/** 지문·보기에서 단어를 드래그(모바일은 길게 눌러 선택)해 단어장에 담기 */
function WordPicker({ words, wordbook }: Pick<Props, "words" | "wordbook">) {
  const [sel, setSel] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const onSel = () => {
      const s = window.getSelection();
      let txt = s?.toString() ?? "";
      txt = txt.replace(/[\s0-9A-Za-z，。、；：？！“”‘’（）()《》〈〉…—·.,!?"']/g, "").trim();
      if (txt && txt.length <= 10 && /^[㐀-鿿]+$/.test(txt)) {
        setSel(txt);
        setSaved(false);
      }
    };
    document.addEventListener("selectionchange", onSel);
    return () => document.removeEventListener("selectionchange", onSel);
  }, []);

  if (!sel) {
    return (
      <p className="text-[12px] text-muted">
        📝 지문·보기에서 단어를 <b>드래그</b>(모바일은 길게 눌러 선택)하면 단어장에 담을 수 있어요.
      </p>
    );
  }
  const w = wordInfo(words, sel);
  const has = wordbook.has(sel) || saved;
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line2 bg-surface-2 px-3 py-2 text-[13px]">
      <span className="text-muted">담기</span>
      <b lang="zh" className="font-cn-sans text-ink">
        {sel}
      </b>
      {w.p && <span className="hsk-pinyin">{w.p}</span>}
      <span className="min-w-0 flex-1 text-bodytx">{w.k || "뜻 정보 없음"}</span>
      <button
        type="button"
        disabled={has}
        onClick={async () => {
          if (await wordbook.add({ h: sel, p: w.p, k: w.k })) {
            setSaved(true);
            try {
              window.getSelection()?.removeAllRanges();
            } catch {
              /* noop */
            }
          }
        }}
        className="rounded-lg bg-seal px-2.5 py-1 text-[12px] font-semibold text-seal-ink disabled:opacity-50"
      >
        {has ? "담김" : "+ 단어장"}
      </button>
    </div>
  );
}
