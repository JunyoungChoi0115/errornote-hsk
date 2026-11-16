"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@/i18n/routing";
import { useHskData } from "@/lib/hsk-practice/data";
import { useHskProgress, useWordbook } from "@/lib/hsk-practice/use-progress";
import { featuredGroups, featuredLabel, INCLUDE_EXAM_ITEMS, MODE_FIXED_LEVEL, MOCK_MODES, orderedGroups, QLABEL_KO, regularGroups, STAT_MODES, type ModeGroup } from "@/lib/hsk-practice/constants";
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

// 문제 풀이 — HSK 대비 사이트의 "문제" 탭.
// 유형별 문제 은행 · 실전 모의고사 · 유형 골라 풀기 · 틀린 문제 복습 · 단어장 퀴즈.

type Run = { kind: "picked"; ids: string[] } | { kind: "mode"; mode: QuizMode } | { kind: "mock"; n: number } | { kind: "custom"; n: number } | { kind: "review" } | { kind: "wb" };

const LENGTHS: { value: "10" | "20" | "all"; label: string }[] = [
  { value: "10", label: "10문제" },
  { value: "20", label: "20문제" },
  { value: "all", label: "전체" },
];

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
  // 유형 하나를 풀 때 한 번에 풀 문제 수
  const [qlen, setQlen] = useState<"10" | "20" | "all">("10");
  const lvOf = (m: QuizMode): LevelFilter => MODE_FIXED_LEVEL[m] ?? level;
  const [picks, setPicks] = useState<Set<QuizMode>>(new Set());
  const [run, setRun] = useState<{ run: Run; items: QuizItem[]; key: number } | null>(null);
  // PDF 문제지: 고른 유형·문항 수
  const [pdfPicks, setPdfPicks] = useState<Set<QuizMode>>(new Set());
  const [pdfCount, setPdfCount] = useState("10");
  // 문항 직접 고르기(→ PDF 또는 바로 풀기)
  const [pickHow, setPickHow] = useState<"random" | "pick">("random");
  const [pickedIds, setPickedIds] = useState<string[]>([]);
  const [sheet, setSheet] = useState<QuizItem[] | null>(null);
  // 온라인 문제지(한 화면 풀이 → 채점 → 결과지 PDF·교수님께 제출)
  const [solve, setSolve] = useState<QuizItem[] | null>(null);
  // 교수님 배포 세트를 푸는 중이면 그 화면만 보인다
  const [classActive, setClassActive] = useState<ClassActive | null>(null);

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

  const begin = (r: Run) => {
    let items: QuizItem[] = [];
    if (r.kind === "picked") items = resolveItems(bank, r.ids);
    else if (r.kind === "mode") items = startModeQuiz(bank, progress, r.mode, lvOf(r.mode), qlen === "all" ? undefined : Number(qlen));
    else if (r.kind === "mock") items = startMockQuiz(bank, level, r.n);
    else if (r.kind === "custom") items = startMixedQuiz(bank, [...picks], level, r.n);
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
    return groupByPassage(startMixedQuiz(bank, [...pdfPicks], level, Number(pdfCount)));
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
      run.run.kind === "picked" ? "고른 문항 풀기" : run.run.kind === "mock" ? "실전 모의고사" : run.run.kind === "review" ? "틀린 문제 복습" : run.run.kind === "wb" ? "단어장 퀴즈" : "연습";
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
  const customPool = [...picks].reduce((s, m) => s + count(m), 0);
  const pdfPool = [...pdfPicks].reduce((s, m) => s + count(m), 0);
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
  // 유형 묶음 카드(제목·설명·유형 버튼) — 수업 과제 묶음은 맨 위, 기본 묶음은 아래에서 같은 모양으로 그린다
  const renderGroup = (g: ModeGroup, featured = false) => (
        <section key={g.label} className={featured ? "rounded-xl3 border-2 border-seal/40 bg-seal-soft/30 p-3" : undefined}>
          <p className="hsk-eyebrow mb-1 mt-2 flex flex-wrap items-center gap-1.5">
            {g.label}
            {featured && g.tag && <span className="rounded-full bg-seal px-2 py-0.5 text-[10.5px] font-bold normal-case tracking-normal text-white">📌 {g.tag}</span>}
            {featured && <span className="rounded-full bg-gold px-2 py-0.5 text-[10.5px] font-bold normal-case tracking-normal text-ink">NEW · {featuredLabel(g)}</span>}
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
                    <span className="block text-[11.5px] text-muted">{n ? (qlen !== "all" && n > Number(qlen) ? `${n}문항 중 ${qlen}문제씩` : `${n}문항`) : "문항 없음"}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
  );

  return (
    <div className="space-y-4">
      <PageHead
        eyebrow="练习 · 문제 풀이"
        title="HSK 유형별 문제"
        sub="급수를 고르고 유형을 골라 풀어요. 한번 틀린 문제는 같은 유형을 풀 때 앞쪽에 🔁 복습으로 다시 나와요."
      />
      {progErr && <Notice>{progErr}</Notice>}

      <ClassAssignments bank={bank} active={null} onActive={setClassActive} />

      <div>
        <p className="mb-1.5 text-[12px] font-semibold text-muted">급수 선택</p>
        <Seg label="급수" options={LEVELS} value={level} onChange={setLevel} />
      </div>
      <div>
        <p className="mb-1.5 text-[12px] font-semibold text-muted">한 번에 풀 문제 수 (유형을 누르면 이만큼 골고루 뽑아요)</p>
        <Seg label="문제 수" options={LENGTHS} value={qlen} onChange={setQlen} />
      </div>

      {/* 수업 과제로 추가된 문제 — 최신순으로 맨 위에 */}
      {FEATURED.length > 0 && (
        <div className="space-y-3">
          <p className="flex items-center gap-1.5 text-[13px] font-extrabold text-ink">
            <span aria-hidden>📌</span> 수업 과제로 추가된 문제
          </p>
          {FEATURED.map((g) => renderGroup(g, true))}
        </div>
      )}

      {totalReview > 0 && (
        <button
          type="button"
          onClick={() => begin({ kind: "review" })}
          className="card-pop flex w-full items-center gap-3 rounded-xl2 border border-seal-soft bg-seal-soft/60 p-4 text-left"
        >
          <span className="text-2xl" aria-hidden>
            🔁
          </span>
          <span className="min-w-0 flex-1">
            <b className="block text-ink">틀렸던 문제 {totalReview}개 복습하기</b>
            <span className="text-[12.5px] text-bodytx">여러 유형을 섞어서 약점만 다시 풀어요</span>
          </span>
          <span className="font-semibold text-seal">시작 →</span>
        </button>
      )}

      <section className="hsk-card accent p-4">
        <p className="flex items-center gap-2">
          <span aria-hidden>🎯</span>
          <b className="text-ink">실전 모의고사</b>
        </p>
        <p className="mt-0.5 text-[12.5px] text-bodytx">听力·阅读·词语·排序 등 여러 유형을 무작위로 섞어 한 번에 풀어요 (현재 급수 기준)</p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {[15, 30, 45].map((n) => (
            <button key={n} type="button" disabled={mockPool < n} onClick={() => begin({ kind: "mock", n })} className="hsk-btn ghost py-2.5 text-[14px]">
              {n}문항
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-xl3 border border-hairline bg-surface p-4">
        <p className="flex items-center gap-2">
          <span aria-hidden>📒</span>
          <b className="text-ink">내 단어장 퀴즈</b>
        </p>
        <p className="mt-0.5 text-[12.5px] text-bodytx">
          단어장에 담은 {wbCount}개 단어로 뜻 맞추기·단어 맞추기·빈칸 문제를 만들어요.{" "}
          <Link href="/vocabulary" className="underline underline-offset-2">
            단어장 보기
          </Link>
        </p>
        <button type="button" disabled={wbCount === 0} onClick={() => begin({ kind: "wb" })} className="hsk-btn ghost mt-3 w-full py-2.5 text-[14px]">
          {wbCount ? "10문항 풀기" : "담은 단어가 없어요"}
        </button>
      </section>

      <section className="rounded-xl3 border border-hairline bg-surface p-4">
        <p className="flex items-center gap-2">
          <span aria-hidden>📄</span>
          <b className="text-ink">문제지 풀기 · 결과 PDF로 교수님께 제출</b>
        </p>
        <p className="mt-0.5 text-[12.5px] text-bodytx">
          유형을 골라 무작위로 뽑거나 문항을 직접 골라 한 화면에서 온라인으로 풀어요. 다 풀면 고른 답·정답·해설이 담긴 결과지가 나오고, PDF로 저장하거나 교수님께 제출할 수 있어요. 종이에 풀고 싶으면 빈 문제지 PDF도 받을 수 있어요. (듣기 유형은 제외)
        </p>
        <div className="mt-3">
          <Seg
            label="뽑는 방식"
            options={[
              { value: "random", label: "유형 골라 무작위" },
              { value: "pick", label: "문항 직접 고르기" },
            ]}
            value={pickHow}
            onChange={setPickHow}
          />
        </div>
        {pickHow === "pick" ? (
          <div className="mt-3">
            <QuestionPicker bank={bank} level={level} selected={pickedIds} onChange={setPickedIds} />
            <button type="button" disabled={!pickedIds.length} onClick={startSolve} className="hsk-btn mt-3 w-full py-3 text-[14px]">
              {pickedIds.length ? `온라인으로 풀기 (${pickedIds.length}문항)` : "문항을 하나 이상 체크하세요"}
            </button>
            <button type="button" disabled={!pickedIds.length} onClick={makeSheet} className="hsk-btn ghost mt-2 w-full py-2.5 text-[13px]">
              빈 문제지 PDF로 받기 (종이에 풀기)
            </button>
          </div>
        ) : (
        <>
        <div className="mt-3 space-y-3">
          {orderedGroups().map((g) => (
            <div key={g.label}>
              <p className="mb-1.5 text-[11.5px] font-bold text-muted">{g.label}</p>
              <div className="flex flex-wrap gap-1.5">
                {g.modes
                  .filter((m) => m.mode !== "listen")
                  .map((m) => {
                    const n = count(m.mode);
                    const on = pdfPicks.has(m.mode);
                    return (
                      <button
                        key={m.mode}
                        type="button"
                        aria-pressed={on}
                        disabled={!n}
                        onClick={() =>
                          setPdfPicks((s) => {
                            const next = new Set(s);
                            if (next.has(m.mode)) next.delete(m.mode);
                            else next.add(m.mode);
                            return next;
                          })
                        }
                        className="hsk-chip disabled:opacity-40"
                      >
                        <span lang="zh" className="mr-1 font-cn-sans">
                          {m.k}
                        </span>
                        {QLABEL_KO[m.mode]}
                      </button>
                    );
                  })}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-3">
          <p className="mb-1.5 text-[12px] font-semibold text-muted">문항 수</p>
          <Seg
            label="문항 수"
            options={["10", "20", "30"].map((v) => ({ value: v, label: `${v}문항`, disabled: pdfPool < Number(v) }))}
            value={pdfCount}
            onChange={setPdfCount}
          />
        </div>
        <button type="button" disabled={!pdfPicks.size || pdfPool < 1} onClick={startSolve} className="hsk-btn mt-3 w-full py-3 text-[14px]">
          {pdfPicks.size ? `온라인으로 풀기 (${Math.min(Number(pdfCount), pdfPool)}문항)` : "유형을 하나 이상 고르세요"}
        </button>
        <button type="button" disabled={!pdfPicks.size || pdfPool < 1} onClick={makeSheet} className="hsk-btn ghost mt-2 w-full py-2.5 text-[13px]">
          빈 문제지 PDF로 받기 (종이에 풀기)
        </button>
        {pdfPicks.size > 0 && pdfPool < Number(pdfCount) && (
          <p className="mt-1.5 text-[12px] text-muted">고른 유형에서 출제 가능한 문항이 {pdfPool}개라 {pdfPool}문항으로 만들어요.</p>
        )}
        </>
        )}
      </section>

      <section className="rounded-xl3 border border-hairline bg-surface p-4">
        <p className="flex items-center gap-2">
          <span aria-hidden>🧩</span>
          <b className="text-ink">유형 골라서 풀기</b>
        </p>
        <p className="mt-0.5 text-[12.5px] text-bodytx">원하는 유형만 체크하고 5·10·15문항씩 풀어요</p>
        <div className="mt-3 space-y-3">
          {orderedGroups().map((g) => (
            <div key={g.label}>
              <p className="mb-1.5 text-[11.5px] font-bold text-muted">{g.label}</p>
              <div className="flex flex-wrap gap-1.5">
                {g.modes.map((m) => {
                  const n = count(m.mode);
                  const on = picks.has(m.mode);
                  return (
                    <button
                      key={m.mode}
                      type="button"
                      aria-pressed={on}
                      disabled={!n}
                      onClick={() =>
                        setPicks((s) => {
                          const next = new Set(s);
                          if (next.has(m.mode)) next.delete(m.mode);
                          else next.add(m.mode);
                          return next;
                        })
                      }
                      className="hsk-chip disabled:opacity-40"
                    >
                      <span lang="zh" className="mr-1 font-cn-sans">
                        {m.k}
                      </span>
                      {QLABEL_KO[m.mode]}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {[5, 10, 15].map((n) => (
            <button key={n} type="button" disabled={customPool < n} onClick={() => begin({ kind: "custom", n })} className="hsk-btn ghost py-2.5 text-[14px]">
              {n}문항
            </button>
          ))}
        </div>
        <p className="mt-2 text-[12px] text-muted">
          {picks.size ? `선택 ${picks.size}개 유형 · 출제 가능 ${customPool}문항` : "위에서 유형을 하나 이상 선택하세요."}
        </p>
      </section>

      {regularGroups().map((g) => renderGroup(g))}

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
            <ul className="mt-3 space-y-1.5">
              {stats.map((s) => (
                <li key={s.m} className="flex items-center gap-2 text-[12.5px]">
                  <span className="w-[7.5em] flex-none truncate text-bodytx">{QLABEL_KO[s.m]}</span>
                  <span className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-surface-2">
                    <i
                      className="block h-full rounded-full"
                      style={{ width: `${s.pct ?? 0}%`, background: s.pct == null ? "transparent" : s.pct < 60 ? "var(--seal)" : "var(--jade)" }}
                    />
                  </span>
                  <span className="w-[6.5em] flex-none text-right font-mono text-[11.5px] text-muted">
                    {s.seen ? `${s.pct}% (${s.correct}/${s.seen})` : "—"}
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
    </div>
  );
}
