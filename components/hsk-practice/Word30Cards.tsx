"use client";

// HSK 3.0 새 5·6급 단어 카드 — errornote 단어 학습(StudyClient)과 같은 방식:
// 한자 → (탭) 병음·뜻·급수 변화·예문 → 4단계 자기평가, 간격 반복(progress.cards30, 기존 카드와 따로).
import { useMemo, useState, type ReactNode } from "react";
import { grade, todayStr } from "@/lib/hsk-practice/progress";
import { wordExamples, type SentenceSources } from "@/lib/hsk-practice/quiz";
import type { HskProgress, SrsCard } from "@/lib/hsk-practice/types";
import { Seg, SpeakButton, Stat } from "./ui";

/** [급수, 단어, 병음, 한국어 뜻, 영어 뜻, 기존 급수(0=없음), 변화] */
export type Row30 = [number, string, string, string, string, number, "n" | "s" | "u" | "d"];
type Ch = "all" | "n" | "s" | "u" | "d";
type Update = (fn: (p: HskProgress) => void) => void;

const CH_LABEL: Record<Exclude<Ch, "all">, string> = { n: "신규", s: "유지", u: "상향", d: "하향" };
const CH_LONG: Record<Exclude<Ch, "all">, (r: Row30) => string> = {
  n: () => "기존 HSK에 없던 새 단어",
  s: (r) => `기존에도 ${r[5]}급`,
  u: (r) => `기존 ${r[5]}급 → 새 ${r[0]}급으로 올라감`,
  d: (r) => `기존 ${r[5]}급 → 새 ${r[0]}급으로 내려옴`,
};
const SIZES = ["10", "20", "30"] as const;

const GRADES: { g: 0 | 1 | 2 | 3; label: string; color: string; hint: string }[] = [
  { g: 0, label: "뜻, 단어 둘 다 몰라요", color: "var(--seal)", hint: "곧 다시" },
  { g: 1, label: "보긴 했는데 잘 몰라요", color: "var(--gold)", hint: "10분 뒤" },
  { g: 2, label: "아는데 헷갈려요", color: "var(--jade)", hint: "내일" },
  { g: 3, label: "잘 알고 있어요", color: "var(--focus)", hint: "며칠 뒤" },
];

interface Session {
  q: string[];
  idx: number;
  reveal: boolean;
  pin: boolean;
  done: Set<string>;
}

export default function Word30Cards({
  rows,
  lv,
  progress,
  update,
  words,
  children,
}: {
  /** 카드를 넘기지 않을 때만 아래에 보일 것(단어 목록·뜻 고르기) */
  children?: ReactNode;
  rows: Row30[];
  lv: "5" | "6";
  progress: HskProgress;
  update: Update;
  words: SentenceSources | null;
}) {
  const [ch, setCh] = useState<Ch>("n");
  const [size, setSize] = useState<(typeof SIZES)[number]>("20");
  const [session, setSession] = useState<Session | null>(null);
  const cards = progress.cards30 ?? {};
  const byWord = useMemo(() => new Map(rows.map((r) => [r[1], r])), [rows]);
  const pool = useMemo(() => rows.filter((r) => r[3] && (ch === "all" || r[6] === ch)), [rows, ch]);

  const now = Date.now();
  const due = pool.filter((r) => cards[r[1]] && cards[r[1]].state !== "new" && (cards[r[1]].due ?? 0) <= now);
  const fresh = pool.filter((r) => !cards[r[1]]);
  const learned = rows.filter((r) => cards[r[1]]?.state === "review").length;

  const start = () => {
    const n = Number(size);
    const q = [...due.map((r) => r[1]).slice(0, n)];
    // 새 카드는 섞어서(목록이 병음 순이라 그대로면 감탄사부터 나온다)
    for (const r of [...fresh].sort(() => Math.random() - 0.5)) {
      if (q.length >= n) break;
      q.push(r[1]);
    }
    if (q.length) setSession({ q, idx: 0, reveal: false, pin: false, done: new Set() });
  };

  const doGrade = (g: 0 | 1 | 2 | 3) => {
    if (!session) return;
    const w = session.q[session.idx];
    update((p) => {
      const all = (p.cards30 ??= {});
      const c: SrsCard = all[w] ?? { state: "new", ease: 2.5, interval: 0, reps: 0, introduced: todayStr() };
      grade(c, g);
      all[w] = c;
    });
    const q = [...session.q];
    // 모르는 카드는 이번 세션 뒤쪽에 한 번 더
    if (g === 0 && q.filter((x) => x === w).length < 3) q.splice(Math.min(q.length, session.idx + 4), 0, w);
    const done = new Set(session.done).add(w);
    setSession({ ...session, q, idx: session.idx + 1, reveal: false, done });
  };

  const cur = session && session.idx < session.q.length ? byWord.get(session.q[session.idx]) : undefined;
  const examples = useMemo(() => (cur && words ? wordExamples(words, cur[1]).slice(0, 2) : []), [cur, words]);

  if (session && cur) {
    const c = cards[cur[1]];
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between text-[12.5px] text-muted">
          <button type="button" onClick={() => setSession(null)} className="rounded-lg border border-line2 bg-raise px-2.5 py-1 font-semibold text-bodytx hover:text-ink">
            ← 그만하기
          </button>
          <span className="font-mono">
            {session.idx + 1} / {session.q.length}
          </span>
        </div>
        <div className="hsk-progress">
          <i style={{ width: `${(session.idx / session.q.length) * 100}%` }} />
        </div>
        <div
          role={session.reveal ? undefined : "button"}
          tabIndex={session.reveal ? undefined : 0}
          aria-label={session.reveal ? undefined : "뜻 보기"}
          onClick={() => !session.reveal && setSession({ ...session, reveal: true })}
          onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && !session.reveal && setSession({ ...session, reveal: true })}
          className={`hsk-card relative px-6 pb-7 pt-10 text-center ${session.reveal ? "flip" : "cursor-pointer"}`}
        >
          <span className="absolute left-3.5 top-3 rounded-md border border-line2 px-1.5 py-0.5 text-[10.5px] font-bold tracking-wide text-muted">
            새 {cur[0]}급 · {CH_LABEL[cur[6]]}
            {!c ? " · NEW" : ""}
          </span>
          <div lang="zh" className="font-cn-sans text-[56px] font-medium leading-tight text-ink">
            {cur[1]}
          </div>
          {(session.pin || session.reveal) && <div className="mt-1 font-serif text-lg italic text-seal">{cur[2]}</div>}
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <SpeakButton text={cur[1]} label="발음 듣기" />
            {!session.reveal && (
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
            )}
          </div>
          {!session.reveal ? (
            <p className="mt-5 text-[12px] text-muted">탭하면 뜻이 보여요</p>
          ) : (
            <div className="mt-4 text-left">
              <p className="text-center text-[18px] font-semibold text-ink">{cur[3]}</p>
              <p className="mt-0.5 text-center text-[12.5px] italic text-muted">{cur[4]}</p>
              <p className="mt-2 text-center text-[12px] font-semibold text-bodytx">{CH_LONG[cur[6]](cur)}</p>
              {examples.length > 0 && (
                <>
                  <div className="my-4 h-px bg-hairline" />
                  {examples.map((x, k) => (
                    <div key={k} className="mb-2">
                      <p lang="zh" className="whitespace-pre-line font-cn-sans text-[15.5px] text-ink">
                        {x.z}
                      </p>
                      {x.k && <p className="text-[12.5px] text-bodytx">{x.k}</p>}
                    </div>
                  ))}
                  <SpeakButton text={examples[0].z} label="예문" small className="mt-1" />
                </>
              )}
            </div>
          )}
        </div>
        {session.reveal && (
          <div className="grid grid-cols-2 gap-2">
            {GRADES.map(({ g, label, color, hint }) => (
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
                <span className="text-[11px] text-muted">{hint}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {session && (
        <div className="hsk-card p-5 text-center">
          <div className="text-3xl" aria-hidden>
            ✅
          </div>
          <p className="mt-1 text-[15px] font-bold text-ink">이번에 {session.done.size}장을 익혔어요</p>
          <p className="text-[12.5px] text-bodytx">모르는 카드는 곧 다시, 아는 카드는 며칠 뒤 복습으로 나와요.</p>
        </div>
      )}
      <div className="grid grid-cols-3 gap-2">
        <Stat n={due.length} label="복습 예정" tone="seal" />
        <Stat n={fresh.length} label="새 카드" tone="jade" />
        <Stat n={`${learned}/${rows.length}`} label={`익힌 새 ${lv}급`} />
      </div>
      <div className="rounded-xl3 border border-hairline bg-surface p-4">
        <p className="text-[13px] font-bold text-ink">어떤 단어부터?</p>
        <div className="mt-2 grid grid-cols-5 gap-1 rounded-xl2 bg-surface-2 p-1">
          {(["n", "u", "d", "s", "all"] as const).map((k) => {
            const n = rows.filter((r) => r[3] && (k === "all" || r[6] === k)).length;
            return (
              <button
                key={k}
                type="button"
                aria-pressed={ch === k}
                disabled={!n}
                onClick={() => setCh(k)}
                className={`rounded-lg px-1 py-1.5 text-[12.5px] font-bold transition-colors disabled:opacity-40 ${ch === k ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink"}`}
              >
                {k === "all" ? "전체" : CH_LABEL[k]}
                <span className="block text-[10.5px] font-medium text-muted">{n}</span>
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <Seg label="한 번에" options={SIZES.map((s) => ({ value: s, label: `${s}장` }))} value={size} onChange={setSize} />
          <button type="button" onClick={start} disabled={!due.length && !fresh.length} className="hsk-btn px-5 py-2.5 disabled:opacity-40">
            {due.length ? `복습 ${Math.min(due.length, Number(size))} + 새 카드로 시작` : fresh.length ? "카드 학습 시작" : "모두 익혔어요"}
          </button>
        </div>
      </div>
      {children}
    </div>
  );
}
