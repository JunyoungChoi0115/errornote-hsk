"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "@/i18n/routing";
import WritingDictionary from "./WritingDictionary";
import { useHskData } from "@/lib/hsk-practice/data";
import { useHskProgress } from "@/lib/hsk-practice/use-progress";
import { NPD_OPTS } from "@/lib/hsk-practice/constants";
import {
  buildQueue,
  dayRec,
  grade,
  gradePreview,
  learnedCount,
  matureCount,
  planToday,
  studiedToday,
  todayStr,
  uniqueTodayCount,
  streakCount,
} from "@/lib/hsk-practice/progress";
import type { SrsCard } from "@/lib/hsk-practice/types";
import { LoadState, Notice, PageHead, Seg, SpeakButton, Stat } from "./ui";

// 단어 플래시카드 — HSK 대비 사이트의 "학습" 탭.
// 한자 → (탭) 뜻·예문 → 4단계 자기평가, 간격 반복으로 다음 복습일을 정한다.

interface Session {
  q: string[];
  idx: number;
  reveal: boolean;
  pin: boolean;
  seen: number;
  rep: Record<string, number>;
  uniq: Set<string>;
}

const GRADES: { g: 0 | 1 | 2 | 3; label: string; color: string }[] = [
  { g: 0, label: "뜻, 단어 둘 다 몰라요", color: "var(--seal)" },
  { g: 1, label: "보긴 했는데 잘 몰라요", color: "var(--gold)" },
  { g: 2, label: "뜻, 단어를 아는데 헷갈려요", color: "var(--jade)" },
  { g: 3, label: "잘 알고 있어요", color: "var(--focus)" },
];

export default function StudyClient() {
  const { data, error: dataErr } = useHskData("vocab");
  const { progress, error: progErr, update } = useHskProgress();
  const [session, setSession] = useState<Session | null>(null);

  const vocab = data?.vocab;
  const plan = useMemo(() => (progress && vocab ? planToday(progress, vocab, false) : null), [progress, vocab]);

  const start = useCallback(
    (ahead: boolean) => {
      if (!progress || !vocab) return;
      const q = buildQueue(progress, vocab, ahead);
      setSession(q.length ? { q, idx: 0, reveal: false, pin: false, seen: 0, rep: {}, uniq: new Set() } : null);
    },
    [progress, vocab],
  );

  const doGrade = useCallback(
    (g: 0 | 1 | 2 | 3) => {
      if (!session) return;
      const id = session.q[session.idx];
      update(
        (p) => {
          let c: SrsCard | undefined = p.cards[id];
          if (!c) c = p.cards[id] = { state: "new", ease: 2.5, interval: 0, reps: 0 };
          const wasNew = c.state === "new";
          const firstToday = !studiedToday(c);
          grade(c, g);
          const d = dayRec(p);
          if (wasNew) {
            if (!c.introduced) {
              c.introduced = todayStr();
              d.n++;
            }
          } else if (firstToday) d.r++;
        },
        { studied: true },
      );
      setSession((s) => {
        if (!s) return s;
        const q = s.q.slice();
        const rep = { ...s.rep };
        // 틀렸거나 잘 모르는 카드는 몇 장 뒤에 다시 (최대 2번)
        if (g <= 1 && (rep[id] || 0) < 2) {
          rep[id] = (rep[id] || 0) + 1;
          q.splice(Math.min(s.idx + 4, q.length), 0, id);
        }
        const uniq = new Set(s.uniq).add(id);
        return { ...s, q, rep, uniq, seen: s.seen + 1, idx: s.idx + 1, reveal: false, pin: false };
      });
    },
    [session, update],
  );

  // 키보드: Space 뒤집기 · 1~4 평가 · P 병음
  useEffect(() => {
    if (!session || session.idx >= session.q.length) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
      if (e.key === " ") {
        e.preventDefault();
        if (!session.reveal) setSession({ ...session, reveal: true });
      } else if (e.key.toLowerCase() === "p") {
        setSession({ ...session, pin: !session.pin });
      } else if (session.reveal && ["1", "2", "3", "4"].includes(e.key)) {
        doGrade((Number(e.key) - 1) as 0 | 1 | 2 | 3);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [session, doGrade]);

  if (!vocab || !progress || !plan) return <LoadState error={dataErr} />;

  const due = plan.repeat.length + plan.rev.length;
  const d = progress.daily[todayStr()] || { n: 0, r: 0 };

  let stage: React.ReactNode;
  if (session && session.idx < session.q.length) {
    const id = session.q[session.idx];
    const v = vocab.find((x) => x.h === id)!;
    const c = progress.cards[id];
    const isNew = !c || c.state === "new";
    stage = (
      <div>
        <div className="hsk-progress mb-4">
          <i style={{ width: `${(session.idx / session.q.length) * 100}%` }} />
        </div>
        <div
          role={session.reveal ? undefined : "button"}
          tabIndex={session.reveal ? undefined : 0}
          aria-label={session.reveal ? undefined : "뜻 보기"}
          onClick={() => !session.reveal && setSession({ ...session, reveal: true })}
          onKeyDown={(e) => e.key === "Enter" && !session.reveal && setSession({ ...session, reveal: true })}
          className={`hsk-card px-6 pb-7 pt-10 text-center ${session.reveal ? "flip" : "cursor-pointer"}`}
        >
          <span className="absolute left-3.5 top-3 rounded-md border border-line2 px-1.5 py-0.5 text-[10.5px] font-bold tracking-wide text-muted">
            HSK {v.lv}
            {isNew ? " · NEW" : ""}
          </span>
          <div lang="zh" className="font-cn-sans text-[56px] font-medium leading-tight text-ink">
            {v.h}
          </div>
          {session.pin && <div className="mt-1 font-serif text-lg italic text-seal">{v.p}</div>}
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <SpeakButton text={v.h} label={session.reveal ? "단어" : "발음 듣기"} />
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSession({ ...session, pin: !session.pin });
              }}
              className="rounded-full border border-line2 bg-raise px-3.5 py-1.5 text-[13px] font-semibold text-bodytx hover:text-ink"
            >
              {session.pin ? "병음 숨기기" : "병음 보기"}
            </button>
          </div>
          {!session.reveal ? (
            <p className="mt-5 text-[12px] text-muted">탭하면 뜻이 보여요 · Space · P: 병음</p>
          ) : (
            <div className="mt-4 text-left">
              <p className="text-center text-[12px] font-semibold text-muted">{v.pos}</p>
              <p className="mt-1 text-center text-[18px] font-semibold text-ink">{v.k}</p>
              {v.ex && (
                <>
                  <div className="my-4 h-px bg-hairline" />
                  <p lang="zh" className="font-cn-sans text-[16px] text-ink">
                    {v.ex}
                  </p>
                  {session.pin && <p className="font-serif text-[13px] italic text-bodytx">{v.ep}</p>}
                  <p className="text-[13px] text-bodytx">{v.ek}</p>
                  <SpeakButton text={v.ex} label="예문" small className="mt-2" />
                </>
              )}
            </div>
          )}
        </div>
        {session.reveal && (
          <div className="mt-3 grid grid-cols-2 gap-2">
            {GRADES.map(({ g, label, color }) => (
              <button
                key={g}
                type="button"
                onClick={() => doGrade(g)}
                className="flex flex-col items-start rounded-xl2 border border-hairline bg-surface p-3 text-left transition-colors hover:border-line2"
                style={{ boxShadow: `inset 3px 0 0 ${color}` }}
              >
                <span className="font-serif text-lg font-semibold" style={{ color }}>
                  {g + 1}
                </span>
                <span className="text-[12.5px] font-semibold text-ink">{label}</span>
                <span className="text-[11px] text-muted">
                  {g === 0 ? "<5분" : g === 1 ? (isNew ? "10분" : "짧게") : gradePreview(c, g, isNew)}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  } else if (session) {
    stage = (
      <div className="hsk-card p-6 text-center">
        <div className="text-4xl" aria-hidden>
          ✅
        </div>
        <h2 className="mt-2 text-xl text-ink">세션 완료</h2>
        <p className="mt-1 text-sm text-bodytx">
          이번 세션에서 {session.uniq.size}장을 학습했어요.
          {session.seen > session.uniq.size ? ` (틀린 카드 반복 ${session.seen - session.uniq.size}회 포함)` : ""}
        </p>
        <p className="mt-1 font-mono text-[13px] text-jade">
          오늘 새 단어 {d.n}개 · 복습 {d.r}개
        </p>
        <button type="button" className="hsk-btn ghost mx-auto mt-4 block w-full max-w-[240px]" onClick={() => start(false)}>
          계속하기
        </button>
      </div>
    );
  } else if (due === 0 && plan.news.length === 0) {
    const ahead = vocab.some((v) => !progress.cards[v.h] || progress.cards[v.h].state === "new");
    stage = (
      <div className="hsk-card p-6 text-center">
        <div className="text-4xl" aria-hidden>
          🎋
        </div>
        <h2 className="mt-2 text-xl text-ink">오늘 몫 완료</h2>
        <p className="mt-1 text-sm text-bodytx">오늘 목표 {plan.budget}개를 모두 끝냈어요.</p>
        <p className="mt-1 font-mono text-[13px] text-jade">
          오늘 {uniqueTodayCount(progress)}개 학습 · 새 단어 {d.n}개 · 복습 {d.r}개
        </p>
        {plan.backlog > plan.rev.length && (
          <p className="mt-1 text-[12px] text-muted">밀린 복습이 {plan.backlog - plan.rev.length}개 더 남아 있어요. 내일 이어서 나와요.</p>
        )}
        {ahead && (
          <button type="button" className="hsk-btn ghost mx-auto mt-4 block w-full max-w-[240px]" onClick={() => start(true)}>
            미리 더 학습하기
          </button>
        )}
      </div>
    );
  } else {
    stage = (
      <div className="hsk-card p-6 text-center">
        <div lang="zh" className="font-cn-sans text-4xl" aria-hidden>
          🀄
        </div>
        <h2 className="mt-2 text-xl text-ink">학습 시작</h2>
        <p className="mt-1 text-sm text-bodytx">
          복습 {due}개 · 새 단어 {plan.news.length}개가 대기 중이에요.
        </p>
        {plan.backlog > plan.rev.length && (
          <p className="mt-1 text-[12px] text-muted">밀린 복습 {plan.backlog - plan.rev.length}개는 다음 날로 넘어가요.</p>
        )}
        <button type="button" className="hsk-btn mx-auto mt-4 block w-full max-w-[240px]" onClick={() => start(false)}>
          세션 시작
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHead
        eyebrow="单词 · 단어 학습"
        title="HSK 5·6급 플래시카드"
        sub="한자를 보고 뜻을 떠올린 뒤 뒤집어 보세요. 답한 정도에 따라 다음 복습일이 자동으로 정해져요."
      />
      {progErr && <Notice>{progErr}</Notice>}
      <div className="grid grid-cols-3 gap-2">
        <Stat n={due} label="복습 예정" tone="seal" />
        <Stat n={plan.news.length} label="새 단어" tone="jade" />
        <Stat n={`${uniqueTodayCount(progress)}/${plan.budget}`} label="오늘 완료" />
      </div>

      {stage}

      <section className="rounded-xl2 border border-hairline bg-surface p-4">
        <h2 className="text-base text-ink">하루 학습량</h2>
        <p className="mb-2 mt-0.5 text-[12.5px] text-bodytx">새 단어와 복습을 합친 하루 카드 수예요.</p>
        <Seg
          label="하루 학습량"
          options={NPD_OPTS.map((n) => ({ value: String(n), label: `${n}개` }))}
          value={String(progress.settings.newPerDay)}
          onChange={(v) => {
            update((p) => {
              p.settings.newPerDay = Number(v);
            });
            setSession(null);
          }}
        />
      </section>

      <section className="grid grid-cols-3 gap-2">
        <Stat n={streakCount(progress)} label="연속 학습일" tone="gold" />
        <Stat n={learnedCount(progress)} label="학습한 단어" />
        <Stat n={matureCount(progress)} label="장기 기억" tone="jade" />
      </section>

      <nav className="grid grid-cols-2 gap-2" aria-label="단어 더보기">
        <Link
          href="/hsk-dictionary"
          className="flex items-center justify-center gap-1.5 rounded-xl2 border-2 border-seal/40 bg-surface px-3 py-3 text-[14px] font-bold text-seal hover:bg-surface-2"
        >
          📖 전체 단어 사전 →
        </Link>
        <Link
          href="/hsk-progress"
          className="flex items-center justify-center gap-1.5 rounded-xl2 border-2 border-line2 bg-surface px-3 py-3 text-[14px] font-bold text-ink hover:border-seal"
        >
          📈 학습 기록 →
        </Link>
      </nav>

      {/* 아래로 내리면 바로 찾아보는 사전 — 찾은 단어는 내 단어장에 담긴다 */}
      <section id="word-dictionary" className="scroll-mt-20 space-y-2 pt-2">
        <div>
          <p className="hsk-eyebrow">词典 · 바로 찾기</p>
          <h2 className="mt-1 font-serif text-xl text-ink">단어 사전</h2>
          <p className="mt-0.5 text-[12.5px] text-bodytx">HSK 1~6급·신조어·성어를 한자·병음·뜻으로 찾아요. 찾은 단어는 내 단어장에 담겨요.</p>
        </div>
        <WritingDictionary label="단어 사전" className="min-h-[220px]" />
      </section>
    </div>
  );
}
