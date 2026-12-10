"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@/i18n/routing";
import { useHskData } from "@/lib/hsk-practice/data";
import { useHskProgress, useWordbook } from "@/lib/hsk-practice/use-progress";
import SubmitStatus from "./SubmitStatus";
import { featuredGroups, featuredLabel, practiceGroups, INCLUDE_EXAM_ITEMS, MODE_FIXED_LEVEL, MOCK_MODES, orderedGroups, QLABEL_KO, STAT_MODES, type ModeGroup } from "@/lib/hsk-practice/constants";
import {
  buildWordbookQuiz,
  modeCount,
  reviewIds,
  startMixedQuiz,
  startMockQuiz,
  startModeQuiz,
  startReviewQuiz,
  type LevelFilter,
} from "@/lib/hsk-practice/quiz";
import type { QuizItem, QuizMode } from "@/lib/hsk-practice/types";
import QuizRunner from "./QuizRunner";
import PrintSheet from "./PrintSheet";
import ClassAssignments, { type ClassActive } from "./ClassAssignments";
import QuestionPicker from "./QuestionPicker";
import WorksheetSolver from "./WorksheetSolver";
import { resolveItems } from "@/lib/hsk-practice/assignment";
import { LoadState, Notice, PageHead, Seg } from "./ui";
import { useRouteVisible } from "@/components/admin/FeatureGate";
import { PART30, SEC30_KO, type PartKey } from "@/lib/hsk-practice/exam30";
import { startMock30, startPartQuiz } from "@/lib/hsk-practice/exam30-quiz";
import Exam30Picker from "./Exam30Picker";
import { WritingPractice } from "./Hsk30Writing";

// 문제 풀이 — HSK 대비 사이트의 "문제" 탭.
// 유형별 문제 은행 · 실전 모의고사 · 유형 골라 풀기 · 틀린 문제 복습 · 단어장 퀴즈.

type Run = { kind: "mock30"; lv: "5" | "6"; n?: number } | { kind: "part"; part: PartKey; n: number; near: boolean } | { kind: "picked"; ids: string[] } | { kind: "mode"; mode: QuizMode } | { kind: "mock"; n: number } | { kind: "custom"; n: number } | { kind: "review" } | { kind: "wb" };

const COUNTS = ["5", "10", "20", "30"] as const;

const LEVELS: { value: LevelFilter; label: string }[] = [
  { value: "all", label: "전체" },
  { value: "4", label: "4급" },
  { value: "5", label: "5급" },
  { value: "6", label: "6급" },
];

export default function PracticeClient() {
  const { data, error } = useHskData("questions", "vocab", "dict", "trend", "idiom", "gloss");
  const { progress, error: progErr, update } = useHskProgress();
  const wordbook = useWordbook();
  const [level, setLevel] = useState<LevelFilter>("all");
  // 한 번에 풀 문항 수(바로 풀기·문제지·PDF 공통)
  const [qn, setQn] = useState<(typeof COUNTS)[number]>("10");
  const lvOf = (m: QuizMode): LevelFilter => MODE_FIXED_LEVEL[m] ?? level;
  const [picks, setPicks] = useState<Set<QuizMode>>(new Set());
  const [run, setRun] = useState<{ run: Run; items: QuizItem[]; key: number } | null>(null);
  // 문항 직접 고르기(→ PDF 또는 바로 풀기)
  // random: 유형으로 고르기 · any: 🎲 랜덤 출제(급수·문항 수만, 모든 유형에서) · pick: 문항 직접 고르기
  const [pickHow, setPickHow] = useState<"random" | "any" | "pick">("random");
  const [pickedIds, setPickedIds] = useState<string[]>([]);
  const [sheet, setSheet] = useState<QuizItem[] | null>(null);
  // 온라인 문제지(한 화면 풀이 → 채점 → 결과지 PDF·교수님께 제출)
  const [solve, setSolve] = useState<QuizItem[] | null>(null);
  // 교수님 배포 세트를 푸는 중이면 그 화면만 보인다
  const [classActive, setClassActive] = useState<ClassActive | null>(null);
  // HSK 3.0 시험지 구성 — 'HSK 3.0 (시범)'이 보이는 사람에게만. 고른 보기는 이 브라우저에 기억
  const can30 = useRouteVisible("/hsk30");
  const [view30, setView30State] = useState<"30" | "old">(() => {
    try {
      return typeof window !== "undefined" && window.localStorage.getItem("hsk-practice-view") === "old" ? "old" : "30";
    } catch {
      return "30";
    }
  });
  const setView30 = (v: "30" | "old") => {
    setView30State(v);
    try {
      window.localStorage.setItem("hsk-practice-view", v);
    } catch {
      /* 저장 못 해도 이번 화면에선 동작 */
    }
  };
  const show30 = can30 && view30 === "30";
  const [write30, setWrite30] = useState<{ lv: "5" | "6"; part: 0 | 1 } | null>(null);

  // 홈 '수업 과제' 카드의 '바로 풀기'(?start=유형) — 그 유형 10문제를 곧바로 시작
  const autoStarted = useRef(false);
  useEffect(() => {
    if (!data || !progress || autoStarted.current) return;
    autoStarted.current = true;
    const m = new URLSearchParams(window.location.search).get("start") as QuizMode | null;
    if (!m || !data.questions[m]?.length) return;
    window.history.replaceState(null, "", window.location.pathname);
    const items = startModeQuiz(data.questions, progress, m, MODE_FIXED_LEVEL[m] ?? "all", 10);
    if (items.length) setRun({ run: { kind: "mode", mode: m }, items, key: Date.now() });
  }, [data, progress]);

  const words = useMemo(
    () => (data ? { vocab: data.vocab, dict: data.dict, trend: data.trend, idiom: data.idiom, gloss: data.gloss, questions: data.questions } : null),
    [data],
  );

  if (!data || !progress || !words) return <LoadState error={error} />;
  const bank = data.questions;

  // 지금 고른 유형 — 🎲 랜덤 출제면 이 급수에서 문항이 있는 모든 유형
  const chosenModes = (): QuizMode[] =>
    pickHow === "any"
      ? STAT_MODES.filter((m) => {
          const fixed = MODE_FIXED_LEVEL[m]; // 5급 전용 유형(보어 종합·연동문)은 그 급수를 골랐을 때만
          if (fixed && level !== "all" && level !== fixed) return false;
          return modeCount(bank, m, lvOf(m)) > 0;
        })
      : [...picks];

  const begin = (r: Run) => {
    let items: QuizItem[] = [];
    if (r.kind === "mock30") items = startMock30(bank, r.lv === "6" ? 6 : 5, r.n);
    else if (r.kind === "part") items = startPartQuiz(bank, r.part, r.n, r.near);
    else if (r.kind === "picked") items = resolveItems(bank, r.ids);
    else if (r.kind === "mode") items = startModeQuiz(bank, progress, r.mode, lvOf(r.mode), Number(qn));
    else if (r.kind === "mock") items = startMockQuiz(bank, level, r.n);
    // 유형 하나만 골랐으면 그 유형의 '틀린 문제 먼저' 순서를 살린다
    else if (r.kind === "custom") {
      const cm = chosenModes();
      items = cm.length === 1 ? startModeQuiz(bank, progress, cm[0], lvOf(cm[0]), r.n) : startMixedQuiz(bank, cm, level, r.n);
    }
    else if (r.kind === "review") items = startReviewQuiz(progress);
    else items = buildWordbookQuiz(words, wordbook.items ?? [], 10);
    if (!items.length) return;
    setRun({ run: r, items, key: Date.now() });
    window.scrollTo(0, 0);
  };

  // 같은 지문 문항은 붙여서(문제지에 지문을 한 번만 싣기 위해) 순서를 정리
  const groupByPassage = (items: QuizItem[]) => {
    const order: string[] = [];
    const groups = new Map<string, QuizItem[]>();
    items.forEach((it, i) => {
      const key = it.passage ? `p:${it.passage}` : `q:${i}`;
      if (!groups.has(key)) {
        groups.set(key, []);
        order.push(key);
      }
      groups.get(key)!.push(it);
    });
    return order.flatMap((k) => groups.get(k)!);
  };
  // 고른 조건으로 문항 뽑기 — 직접 고르기면 고른 문항, 아니면 유형·문항 수로 무작위
  const drawItems = () => {
    if (pickHow === "pick") return pickedIds.length ? groupByPassage(resolveItems(bank, pickedIds)) : [];
    return groupByPassage(startMixedQuiz(bank, chosenModes().filter((m) => m !== "listen"), level, Number(qn)));
  };
  const makeSheet = () => {
    const items = drawItems();
    if (!items.length) return;
    setSheet(items);
    window.scrollTo(0, 0);
  };
  const startSolve = () => {
    const items = drawItems();
    if (!items.length) return;
    setSolve(items);
    window.scrollTo(0, 0);
  };

  if (write30) {
    return (
      <div className="space-y-3">
        <button
          type="button"
          onClick={() => setWrite30(null)}
          className="rounded-lg border border-line2 bg-raise px-2.5 py-1 text-[12px] font-semibold text-bodytx hover:text-ink"
        >
          ← 문제 고르기로
        </button>
        <WritingPractice key={`${write30.lv}-${write30.part}`} lv={write30.lv} part={write30.part} />
      </div>
    );
  }

  if (classActive) return <ClassAssignments bank={bank} active={classActive} onActive={setClassActive} />;

  if (solve) {
    const types = [...new Set(solve.map((it) => QLABEL_KO[it.mode] ?? it.mode))];
    return (
      <WorksheetSolver
        items={solve}
        title={`HSK 문제지 · ${types.slice(0, 3).join("·")}${types.length > 3 ? " 외" : ""}`}
        onBack={() => setSolve(null)}
      />
    );
  }

  if (sheet) {
    return (
      <PrintSheet
        items={sheet}
        levelLabel={LEVELS.find((l) => l.value === level)?.label ?? "전체"}
        typeLabels={[...new Set(sheet.map((it) => QLABEL_KO[it.mode] ?? it.mode))]}
        onBack={() => setSheet(null)}
        onReshuffle={makeSheet}
        hideReshuffle={pickHow === "pick"}
      />
    );
  }

  if (run) {
    const title =
      run.run.kind === "mock30" ? `HSK 3.0 ${run.run.lv}급 ${run.run.n ? `미니 모의고사 ${run.run.n}` : "정식 모의고사"}` : run.run.kind === "part" ? `3.0 ${PART30[run.run.part].lv}급 ${SEC30_KO[PART30[run.run.part].sec]} ${PART30[run.run.part].no}부분 · ${PART30[run.run.part].name}` : run.run.kind === "picked" ? "고른 문항 풀기" : run.run.kind === "mock" ? "실전 모의고사" : run.run.kind === "review" ? "틀린 문제 복습" : run.run.kind === "wb" ? "단어장 퀴즈" : run.run.kind === "custom" && pickHow === "any" ? "🎲 랜덤 출제" : run.run.kind === "custom" && picks.size === 1 ? `${QLABEL_KO[[...picks][0]] ?? "유형"} 연습` : "연습";
    return (
      <QuizRunner
        key={run.key}
        items={run.items}
        title={title}
        progress={progress}
        update={update}
        words={words}
        wordbook={wordbook}
        onExit={() => setRun(null)}
        onRetry={() => begin(run.run)}
      />
    );
  }

  const count = (m: QuizMode) => modeCount(bank, m, lvOf(m));
  const mockPool = MOCK_MODES.reduce((s, m) => s + count(m), 0);
  const chosen = chosenModes();
  const customPool = chosen.reduce((s, m) => s + count(m), 0);
  const sheetPool = chosen.filter((m) => m !== "listen").reduce((s, m) => s + count(m), 0);
  const totalReview = reviewIds(progress).length;
  const wbCount = wordbook.items?.length ?? 0;

  // 정답률 통계
  const stats = STAT_MODES.map((m) => {
    const s = progress.quiz.stats[m] || { seen: 0, correct: 0 };
    return { m, ...s, pct: s.seen ? Math.round((s.correct / s.seen) * 100) : null, rc: reviewIds(progress, m).length };
  });
  const totalSeen = stats.reduce((a, s) => a + s.seen, 0);
  const totalCorrect = stats.reduce((a, s) => a + s.correct, 0);
  const attempted = stats.filter((s) => s.seen > 0);
  const weakest = attempted.length ? attempted.reduce((a, b) => ((b.pct ?? 0) < (a.pct ?? 0) ? b : a)) : null;

  const FEATURED = featuredGroups();
  const PRACTICE = practiceGroups();
  // 유형 묶음 카드(제목·설명·유형 버튼) — 수업 과제 묶음은 맨 위, 기본 묶음은 아래에서 같은 모양으로 그린다
  const renderGroup = (g: ModeGroup, featured = false, practice = false) => (
        <section key={g.label} className={featured ? "rounded-xl3 border-2 border-seal/40 bg-seal-soft/30 p-3" : practice ? "rounded-xl3 border border-jade/40 bg-jade-soft/30 p-3" : undefined}>
          <p className="hsk-eyebrow mb-1 mt-2 flex flex-wrap items-center gap-1.5">
            {g.label}
            {featured && g.tag && <span className="rounded-full bg-seal px-2 py-0.5 text-[10.5px] font-bold normal-case tracking-normal text-white">📌 {g.tag}</span>}
            {featured && <span className="rounded-full bg-gold px-2 py-0.5 text-[10.5px] font-bold normal-case tracking-normal text-ink">NEW · {featuredLabel(g)}</span>}
            {practice && <span className="rounded-full bg-jade px-2 py-0.5 text-[10.5px] font-bold normal-case tracking-normal text-white">✏️ 자율 연습</span>}
            {practice && <span className="rounded-full bg-gold px-2 py-0.5 text-[10.5px] font-bold normal-case tracking-normal text-ink">{featuredLabel(g)}</span>}
            {featured && <span className="normal-case tracking-normal"><SubmitStatus modes={g.modes.map((m) => m.mode)} since={g.addedAt} /></span>}
          </p>
          {g.desc && <p className="mb-2 text-[12.5px] leading-relaxed text-bodytx">{g.desc}</p>}
          <div className="grid grid-cols-2 gap-2">
            {g.modes.map((m) => {
              const n = count(m.mode);
              const rc = reviewIds(progress, m.mode).length;
              return (
                <button
                  key={m.mode}
                  type="button"
                  disabled={!n}
                  onClick={() => begin({ kind: "mode", mode: m.mode })}
                  className="card-pop relative flex items-start gap-2.5 rounded-xl2 border border-hairline bg-surface p-3 text-left hover:border-seal disabled:opacity-45"
                >
                  {rc > 0 && <span className="absolute right-2 top-2 rounded-full bg-seal-soft px-1.5 text-[10.5px] font-bold text-seal">복습 {rc}</span>}
                  <span lang="zh" className="flex h-9 w-9 flex-none items-center justify-center rounded-xl bg-seal-soft font-cn text-lg font-bold text-seal">
                    {m.k}
                  </span>
                  <span className="min-w-0">
                    <span lang="zh" className="block font-cn-sans text-[14px] font-semibold text-ink">
                      {m.zh}
                    </span>
                    <span className="block text-[12px] leading-snug text-bodytx">{m.ko}</span>
                    <span className="block text-[11.5px] text-muted">{n ? (n > Number(qn) ? `${n}문항 중 ${qn}문제씩` : `${n}문항`) : "문항 없음"}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
  );

  const toggle = (m: QuizMode) =>
    setPicks((s) => {
      const next = new Set(s);
      if (next.has(m)) next.delete(m);
      else next.add(m);
      return next;
    });
  const nPlay = Math.min(Number(qn), customPool);
  const nSheet = Math.min(Number(qn), sheetPool);

  return (
    <div className="space-y-4">
      <PageHead
        eyebrow="练习 · 문제 풀이"
        title="HSK 유형별 문제"
        sub="유형을 고르고 문항 수를 정해 풀어요. 한번 틀린 문제는 같은 유형을 풀 때 앞쪽에 🔁 복습으로 다시 나와요."
      />
      {progErr && <Notice>{progErr}</Notice>}

      <ClassAssignments bank={bank} active={null} onActive={setClassActive} />

      {/* 수업 과제로 추가된 문제 — 최신순으로 맨 위에 */}
      {FEATURED.length > 0 && (
        <div className="space-y-3">
          <p className="flex items-center gap-1.5 text-[13px] font-extrabold text-ink">
            <span aria-hidden>📌</span> 수업 과제로 추가된 문제
          </p>
          {FEATURED.map((g) => renderGroup(g, true))}
        </div>
      )}

      {/* HSK 3.0 시험지 구성 / 기존 유형별 — 3.0 시범이 보이는 사람에게만 고를 수 있다 */}
      {can30 && (
        <Seg
          label="문제 구성"
          options={[
            { value: "30", label: "HSK 3.0 시험지 구성" },
            { value: "old", label: "기존 유형별" },
          ]}
          value={view30}
          onChange={setView30}
        />
      )}
      {show30 && (
        <Exam30Picker
          bank={bank}
          onStart={(part, n, near) => begin({ kind: "part", part, n, near })}
          onMock={(lv, n) => begin({ kind: "mock30", lv, n })}
          onWrite={(lv, part) => {
            setWrite30({ lv, part });
            window.scrollTo(0, 0);
          }}
        />
      )}

      {!show30 && (<>
      {/* 과제가 아닌 자율 연습 묶음 — 제출·제출 현황과 무관 */}
      {PRACTICE.length > 0 && (
        <div className="space-y-3">
          <p className="flex items-center gap-1.5 text-[13px] font-extrabold text-ink">
            <span aria-hidden>✏️</span> 혼자 연습하기 <span className="text-[11.5px] font-medium text-muted">· 과제 아님 · 교수님께 제출되지 않아요</span>
          </p>
          {PRACTICE.map((g) => renderGroup(g, false, true))}
        </div>
      )}

      {/* PC·태블릿: 왼쪽 문제 고르기 / 오른쪽 빠른 시작·정답률. 휴대폰: 차례대로 */}
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start lg:gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        {/* 문제 고르기 — 예전 '유형 카드 목록 · 유형 골라서 풀기 · 문제지 만들기' 세 군데를 하나로 */}
        <section className="min-w-0 rounded-xl3 border border-hairline bg-surface p-4 md:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-2">
              <span aria-hidden>🧩</span>
              <b className="text-ink">문제 고르기</b>
            </p>
            <Seg label="급수" options={LEVELS} value={level} onChange={setLevel} />
          </div>
          {/* 고르는 방법 3가지 */}
          <div role="tablist" aria-label="문제 고르는 방법" className="mt-3 grid grid-cols-3 gap-1 rounded-xl2 bg-surface-2 p-1">
            {(
              [
                ["random", "유형으로 고르기"],
                ["any", "🎲 랜덤 출제"],
                ["pick", "문항 직접 고르기"],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={pickHow === k}
                onClick={() => setPickHow(k)}
                className={`rounded-lg px-1 py-1.5 text-[12.5px] font-bold transition-colors ${pickHow === k ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink"}`}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-[12.5px] text-bodytx">
            {pickHow === "pick"
              ? "풀고 싶은 문항을 직접 체크해요."
              : pickHow === "any"
                ? "급수와 문항 수만 고르면, 모든 유형에서 무작위로 골라 섞어 줘요."
                : "유형을 하나 이상 눌러 고르세요. 여러 개를 고르면 섞어서 나와요."}
          </p>
          {pickHow === "pick" ? (
            <div className="mt-3">
              <QuestionPicker bank={bank} level={level} selected={pickedIds} onChange={setPickedIds} />
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <button type="button" disabled={!pickedIds.length} onClick={() => begin({ kind: "picked", ids: pickedIds })} className="hsk-btn py-3 text-[14px]">
                  {pickedIds.length ? `바로 풀기 (${pickedIds.length}문항)` : "문항을 하나 이상 체크하세요"}
                </button>
                <button type="button" disabled={!pickedIds.length} onClick={startSolve} className="hsk-btn ghost py-3 text-[14px]">
                  문제지로 풀고 제출
                </button>
              </div>
              <button type="button" disabled={!pickedIds.length} onClick={makeSheet} className="mt-2 w-full text-[12.5px] font-semibold text-muted underline underline-offset-2 disabled:opacity-40">
                빈 문제지 PDF로 받기 (종이에 풀기)
              </button>
            </div>
          ) : (
            <>
              {pickHow === "random" && (
              <div className="mt-3 space-y-3">
                {orderedGroups().map((g) => (
                  <div key={g.label}>
                    <p className="mb-1.5 text-[11.5px] font-bold text-muted" title={g.desc}>
                      {g.label}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {g.modes.map((m) => {
                        const n = count(m.mode);
                        const on = picks.has(m.mode);
                        const rc = reviewIds(progress, m.mode).length;
                        return (
                          <button
                            key={m.mode}
                            type="button"
                            aria-pressed={on}
                            disabled={!n}
                            onClick={() => toggle(m.mode)}
                            title={`${m.zh} · ${n}문항`}
                            className="hsk-chip disabled:opacity-40"
                          >
                            <span lang="zh" className="mr-1 font-cn-sans">
                              {m.k}
                            </span>
                            {QLABEL_KO[m.mode]}
                            {rc > 0 && <span className="ml-1 rounded-full bg-seal-soft px-1.5 text-[10.5px] font-bold text-seal">🔁{rc}</span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
              )}

              <div className={pickHow === "any" ? "mt-3" : "mt-4 border-t border-hairline pt-4"}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[12px] font-semibold text-muted">문항 수</span>
                  <Seg label="문항 수" options={COUNTS.map((v) => ({ value: v, label: `${v}문항` }))} value={qn} onChange={setQn} />
                  {pickHow === "random" && picks.size > 0 && (
                    <button type="button" onClick={() => setPicks(new Set())} className="ml-auto text-[12px] text-muted underline underline-offset-2">
                      선택 해제
                    </button>
                  )}
                </div>
                <p className="mt-2 text-[12px] text-muted">
                  {pickHow === "any"
                    ? `${level === "all" ? "전체 급수" : `HSK ${level}급`} · ${chosen.length}개 유형 · 출제 가능 ${customPool}문항`
                    : picks.size
                      ? `${picks.size}개 유형 선택 · 출제 가능 ${customPool}문항`
                      : "유형을 고르면 여기서 바로 시작해요."}
                </p>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  <button type="button" disabled={!chosen.length || customPool < 1} onClick={() => begin({ kind: "custom", n: Number(qn) })} className="hsk-btn py-3 text-[14px]">
                    {chosen.length ? `${pickHow === "any" ? "🎲 " : ""}바로 풀기 (${nPlay}문항)` : "유형을 하나 이상 고르세요"}
                  </button>
                  <button
                    type="button"
                    disabled={!chosen.length || sheetPool < 1}
                    onClick={startSolve}
                    title="한 화면에서 풀고 채점 → 결과지 PDF 저장·교수님께 제출 (듣기 제외)"
                    className="hsk-btn ghost py-3 text-[14px]"
                  >
                    문제지로 풀고 제출{chosen.length && sheetPool ? ` (${nSheet})` : ""}
                  </button>
                </div>
                <button type="button" disabled={!chosen.length || sheetPool < 1} onClick={makeSheet} className="mt-2 w-full text-[12.5px] font-semibold text-muted underline underline-offset-2 disabled:opacity-40">
                  빈 문제지 PDF로 받기 (종이에 풀기 · 듣기 제외)
                </button>
              </div>
            </>
          )}
        </section>

        <aside className="mt-4 space-y-4 md:grid md:grid-cols-2 md:gap-4 md:space-y-0 lg:mt-0 lg:block lg:space-y-4">
          {/* 빠른 시작 — 틀린 문제 복습 · 실전 모의고사 · 단어장 퀴즈 */}
          <section className="rounded-xl3 border border-hairline bg-surface p-4">
            <p className="mb-2 text-[13px] font-bold text-ink">⚡ 빠른 시작</p>
            {totalReview > 0 && (
              <button
                type="button"
                onClick={() => begin({ kind: "review" })}
                className="card-pop mb-2 flex w-full items-center gap-2.5 rounded-xl2 border border-seal-soft bg-seal-soft/60 p-3 text-left"
              >
                <span className="text-xl" aria-hidden>
                  🔁
                </span>
                <span className="min-w-0 flex-1">
                  <b className="block text-[14px] text-ink">틀렸던 문제 {totalReview}개 복습</b>
                  <span className="text-[12px] text-bodytx">여러 유형을 섞어 약점만 다시</span>
                </span>
              </button>
            )}
            <p className="mt-1 text-[12.5px] font-semibold text-ink">🎯 실전 모의고사 <span className="font-normal text-muted">· 여러 유형 섞기</span></p>
            <div className="mt-1.5 grid grid-cols-3 gap-1.5">
              {[15, 30, 45].map((n) => (
                <button key={n} type="button" disabled={mockPool < n} onClick={() => begin({ kind: "mock", n })} className="hsk-btn ghost py-2 text-[13px]">
                  {n}문항
                </button>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between gap-2">
              <p className="text-[12.5px] font-semibold text-ink">
                📒 단어장 퀴즈 <span className="font-normal text-muted">· 담은 단어 {wbCount}개</span>
              </p>
              <button type="button" disabled={wbCount === 0} onClick={() => begin({ kind: "wb" })} className="hsk-btn ghost px-3 py-1.5 text-[12.5px]">
                {wbCount ? "10문항" : "없음"}
              </button>
            </div>
            <Link href="/vocabulary" className="mt-1 inline-block text-[12px] text-muted underline underline-offset-2">
              단어장 보기
            </Link>
          </section>

          <section className="rounded-xl3 border border-hairline bg-surface p-4">
            <h2 className="text-base text-ink">유형별 정답률</h2>
            {!totalSeen ? (
              <p className="mt-1 text-[12.5px] text-bodytx">아직 푼 문제가 없어요. 유형을 하나 골라 풀어보면 정답률과 자주 틀리는 유형이 쌓여요.</p>
            ) : (
              <>
                <p className="mt-1 text-[13px] text-bodytx">
                  전체 정답률 <b className="text-ink">{Math.round((totalCorrect / totalSeen) * 100)}%</b> · {totalCorrect}/{totalSeen}문항
                </p>
                {weakest && weakest.seen >= 3 && (
                  <p className="mt-0.5 text-[12.5px] text-bodytx">
                    가장 자주 틀리는 유형은 <b className="text-seal">{QLABEL_KO[weakest.m]}</b>이에요 (정답률 {weakest.pct}%).
                  </p>
                )}
                {/* 푼 유형만 — 안 푼 유형까지 줄줄이 나오던 것을 줄였다 */}
                <ul className="mt-3 space-y-1.5">
                  {attempted.map((s) => (
                    <li key={s.m} className="flex items-center gap-2 text-[12.5px]">
                      <span className="w-[7.5em] flex-none truncate text-bodytx">{QLABEL_KO[s.m]}</span>
                      <span className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-surface-2">
                        <i className="block h-full rounded-full" style={{ width: `${s.pct ?? 0}%`, background: (s.pct ?? 0) < 60 ? "var(--seal)" : "var(--jade)" }} />
                      </span>
                      <span className="w-[6.5em] flex-none text-right font-mono text-[11.5px] text-muted">
                        {s.pct}% ({s.correct}/{s.seen})
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>

          <p className="text-[12px] leading-relaxed text-muted">
            답을 고르면 해설이 나오고, 词语选择에서는 모든 보기의 뜻도 함께 나와요. 听力理解는 🔊 버튼으로 다시 들을 수 있어요.
            {INCLUDE_EXAM_ITEMS
              ? " 기출 지문 외에 새로 만든 문항은 '오리지널' 배지로 구분돼요."
              : " 저작권 보호를 위해 오리지널·수업 변형 문항만 출제돼요."}
          </p>
        </aside>
      </div>
      </>)}
    </div>
  );
}
