"use client";

// HSK 3.0 새 5·6급 단어 카드.
// 기본은 '문제로 확인' — 카드마다 보기 3개 문제(한자→뜻 · 예문 빈칸 · 발음 듣고 한자 · 뜻→한자)를 풀고,
// 맞고 틀린 결과·걸린 시간으로 복습 간격을 자동으로 정한다(lib/hsk-practice/card30.ts).
// '빠르게 넘기기'는 뒤집어 보고 몰라요/알아요 두 버튼. 기록은 progress.cards30(기존 단어 카드와 따로).
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { autoGrade, choicesFor, clozeOf, isMastered, pickTask, TASK_KO, type CardTask, type Choice } from "@/lib/hsk-practice/card30";
import { grade, todayStr } from "@/lib/hsk-practice/progress";
import { wordExamples, type SentenceSources } from "@/lib/hsk-practice/quiz";
import { speak } from "@/lib/hsk-practice/tts";
import type { HskProgress, SrsCard } from "@/lib/hsk-practice/types";
import { Seg, SpeakButton, Stat } from "./ui";

/** [급수, 단어, 병음, 한국어 뜻, 영어 뜻, 기존 급수(0=없음), 변화] */
export type Row30 = [number, string, string, string, string, number, "n" | "s" | "u" | "d"];
type Ch = "all" | "n" | "s" | "u" | "d";
type Mode = "quiz" | "flip";
type Update = (fn: (p: HskProgress) => void) => void;

const CH_LABEL: Record<Exclude<Ch, "all">, string> = { n: "신규", s: "유지", u: "상향", d: "하향" };
const CH_LONG: Record<Exclude<Ch, "all">, (r: Row30) => string> = {
  n: () => "기존 HSK에 없던 새 단어",
  s: (r) => `기존에도 ${r[5]}급`,
  u: (r) => `기존 ${r[5]}급 → 새 ${r[0]}급으로 올라감`,
  d: (r) => `기존 ${r[5]}급 → 새 ${r[0]}급으로 내려옴`,
};
const SIZES = ["10", "20", "30"] as const;

interface Prepared {
  word: string;
  task: CardTask;
  choices: Choice[];
  /** 예문 빈칸 문제의 문장·번역 */
  cloze?: { z: string; k: string };
  shownAt: number;
}

interface Session {
  mode: Mode;
  q: string[];
  idx: number;
  cur: Prepared | null;
  /** 고른 보기(문제 모드) */
  picked: string | null;
  /** 뒤집었는지(넘기기 모드) */
  reveal: boolean;
  right: number;
  wrong: Set<string>;
  done: Set<string>;
}

export default function Word30Cards({
  rows,
  lv,
  progress,
  update,
  words,
  ownEx,
  children,
}: {
  /** 새 5·6급 단어 오리지널 예문(낱말 → [예문, 번역]) — 사이트의 다른 예문보다 먼저 쓴다 */
  ownEx?: Record<string, [string, string]>;
  rows: Row30[];
  lv: "5" | "6";
  progress: HskProgress;
  update: Update;
  words: SentenceSources | null;
  /** 카드를 넘기지 않을 때만 아래에 보일 것(단어 목록·뜻 고르기) */
  children?: ReactNode;
}) {
  const [ch, setCh] = useState<Ch>("n");
  const [size, setSize] = useState<(typeof SIZES)[number]>("20");
  const [mode, setMode] = useState<Mode>("quiz");
  const [session, setSession] = useState<Session | null>(null);
  const cards = progress.cards30 ?? {};
  const byWord = useMemo(() => new Map(rows.map((r) => [r[1], r])), [rows]);
  const pool = useMemo(() => rows.filter((r) => r[3] && (ch === "all" || r[6] === ch)), [rows, ch]);
  const meanPool = useMemo(() => rows.filter((r) => r[3]).map((r) => [r[1], r[3]] as [string, string]), [rows]);

  const now = Date.now();
  const due = pool.filter((r) => cards[r[1]] && cards[r[1]].state !== "new" && (cards[r[1]].due ?? 0) <= now);
  const fresh = pool.filter((r) => !cards[r[1]]);
  const mastered = rows.filter((r) => isMastered(cards[r[1]])).length;

  const examplesOf = (w: string) => {
    const own = ownEx?.[w];
    const found = words ? wordExamples(words, w) : [];
    return own ? [{ z: own[0], k: own[1] }, ...found.filter((x) => x.z !== own[0])] : found;
  };

  const prepare = (w: string, card: SrsCard | undefined): Prepared => {
    const r = byWord.get(w)!;
    const cl = examplesOf(w)
      .map((x) => ({ z: clozeOf(x.z, w), k: x.k }))
      .find((x) => x.z);
    const task = pickTask(card, !!cl);
    return {
      word: w,
      task,
      choices: choicesFor(task, w, r[3], meanPool),
      cloze: task === "cloze" && cl ? { z: cl.z!, k: cl.k } : undefined,
      shownAt: Date.now(),
    };
  };

  const start = () => {
    const n = Number(size);
    const q = due.map((r) => r[1]).slice(0, n);
    // 새 카드는 섞어서(목록이 병음 순이라 그대로면 감탄사부터 나온다)
    for (const r of [...fresh].sort(() => Math.random() - 0.5)) {
      if (q.length >= n) break;
      q.push(r[1]);
    }
    if (!q.length) return;
    setSession({ mode, q, idx: 0, cur: prepare(q[0], cards[q[0]]), picked: null, reveal: false, right: 0, wrong: new Set(), done: new Set() });
  };

  /** 등급을 저장하고, 틀린 카드는 이번 세션 뒤쪽에 한 번 더 넣는다 */
  const record = (s: Session, g: 0 | 1 | 2 | 3) => {
    const w = s.q[s.idx];
    update((p) => {
      const all = (p.cards30 ??= {});
      const c: SrsCard = all[w] ?? { state: "new", ease: 2.5, interval: 0, reps: 0, introduced: todayStr() };
      grade(c, g);
      all[w] = c;
    });
    const q = [...s.q];
    if (g === 0 && q.filter((x) => x === w).length < 3) q.splice(Math.min(q.length, s.idx + 4), 0, w);
    return q;
  };

  const choose = (key: string) => {
    if (!session?.cur || session.picked) return;
    const ok = key === session.cur.word;
    const g = autoGrade(ok, Date.now() - session.cur.shownAt, cards[session.cur.word]);
    const q = record(session, g);
    const wrong = new Set(session.wrong);
    if (!ok) wrong.add(session.cur.word);
    setSession({ ...session, q, picked: key, right: session.right + (ok ? 1 : 0), wrong });
  };

  const flipGrade = (known: boolean) => {
    if (!session?.cur) return;
    const c = cards[session.cur.word];
    const q = record(session, known ? (c?.state === "review" ? 3 : 2) : 0);
    const wrong = new Set(session.wrong);
    if (!known) wrong.add(session.cur.word);
    advance({ ...session, q, right: session.right + (known ? 1 : 0), wrong });
  };

  const advance = (s: Session) => {
    const done = new Set(s.done).add(s.q[s.idx]);
    const idx = s.idx + 1;
    // 다음 카드는 방금 저장한 기록을 보고 문제 모양을 정한다(update 는 다음 렌더에 반영되므로 직접 계산)
    const nextW = s.q[idx];
    setSession({ ...s, idx, done, picked: null, reveal: false, cur: nextW ? prepare(nextW, progress.cards30?.[nextW]) : null });
  };

  const cur = session?.cur ?? null;
  const row = cur ? byWord.get(cur.word) : undefined;
  const examples = useMemo(() => (cur ? examplesOf(cur.word).slice(0, 2) : []), [cur?.word]); // eslint-disable-line react-hooks/exhaustive-deps

  // 발음 듣기 문제는 나오자마자 한 번 읽어 준다
  useEffect(() => {
    if (cur && session?.mode === "quiz" && cur.task === "listen") speak(cur.word);
  }, [cur, session?.mode]);

  if (session && cur && row) {
    const answered = session.mode === "quiz" ? !!session.picked : session.reveal;
    const ok = session.picked === cur.word;
    const isNew = !cards[cur.word];
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between text-[12.5px] text-muted">
          <button type="button" onClick={() => setSession(null)} className="rounded-lg border border-line2 bg-raise px-2.5 py-1 font-semibold text-bodytx hover:text-ink">
            ← 그만하기
          </button>
          <span className="font-mono">
            {session.idx + 1} / {session.q.length} · 맞힘 {session.right}
          </span>
        </div>
        <div className="hsk-progress">
          <i style={{ width: `${(session.idx / session.q.length) * 100}%` }} />
        </div>

        <div className="hsk-card relative px-5 pb-6 pt-10 text-center">
          <span className="absolute left-3.5 top-3 rounded-md border border-line2 px-1.5 py-0.5 text-[10.5px] font-bold tracking-wide text-muted">
            새 {row[0]}급 · {CH_LABEL[row[6]]}
            {isNew ? " · NEW" : ""}
          </span>
          {session.mode === "quiz" && (
            <span className="absolute right-3.5 top-3 text-[11px] font-semibold text-muted">{TASK_KO[cur.task]}</span>
          )}

          {/* 앞면 — 문제 모양에 따라 */}
          {(session.mode === "flip" || cur.task === "meaning" || answered) && (
            <div lang="zh" className="font-cn-sans text-[52px] font-medium leading-tight text-ink">
              {row[1]}
            </div>
          )}
          {session.mode === "quiz" && !answered && cur.task === "reverse" && <p className="text-[22px] font-bold text-ink">{row[3]}</p>}
          {session.mode === "quiz" && !answered && cur.task === "listen" && (
            <button type="button" onClick={() => speak(cur.word)} className="mx-auto flex items-center gap-2 rounded-full border border-line2 bg-raise px-5 py-3 text-[15px] font-bold text-ink hover:border-focus">
              🔊 다시 듣기
            </button>
          )}
          {session.mode === "quiz" && cur.task === "cloze" && cur.cloze && (
            <div className="mx-auto mt-1 max-w-[520px]">
              <p lang="zh" className="font-cn-sans text-[19px] leading-relaxed text-ink">
                {answered ? cur.cloze.z.replace("＿＿", `【${row[1]}】`) : cur.cloze.z}
              </p>
              {cur.cloze.k && <p className="mt-1 text-[12.5px] text-bodytx">{cur.cloze.k}</p>}
            </div>
          )}
          {(answered || (session.mode === "quiz" && cur.task === "meaning")) && <div className="mt-1 font-serif text-lg italic text-seal">{row[2]}</div>}
          {(answered || session.mode === "flip") && (
            <div className="mt-3 flex justify-center">
              <SpeakButton text={row[1]} label="발음 듣기" />
            </div>
          )}
          {session.mode === "flip" && !answered && (
            <button type="button" onClick={() => setSession({ ...session, reveal: true })} className="hsk-btn mt-4 px-6 py-2.5">
              뜻 보기
            </button>
          )}

          {/* 보기 3개 */}
          {session.mode === "quiz" && (
            <div className="mx-auto mt-5 grid max-w-[520px] gap-2">
              {cur.choices.map((c) => {
                const right = c.key === cur.word;
                const mine = session.picked === c.key;
                const look = !answered
                  ? "border-line2 bg-raise hover:border-focus"
                  : right
                    ? "border-2 border-[var(--jade)] bg-[var(--jade-soft)] font-semibold"
                    : mine
                      ? "border-2 border-[var(--seal)] bg-[var(--seal-soft)]"
                      : "border-line2 bg-raise opacity-50";
                return (
                  <button
                    key={c.key}
                    type="button"
                    disabled={answered}
                    onClick={() => choose(c.key)}
                    lang={cur.task === "meaning" ? undefined : "zh"}
                    className={`flex items-center justify-between gap-2 rounded-xl2 border px-4 py-3 text-left text-ink transition-colors ${cur.task === "meaning" ? "text-[15px]" : "font-cn-sans text-[20px]"} ${look}`}
                  >
                    <span className="min-w-0 flex-1">{c.text}</span>
                    {answered && right && (
                      <span className="flex-none rounded-full px-2 py-0.5 text-[11.5px] font-bold text-white" style={{ background: "var(--jade)" }}>
                        ✓ 정답
                      </span>
                    )}
                    {answered && mine && !right && (
                      <span className="flex-none rounded-full px-2 py-0.5 text-[11.5px] font-bold text-white" style={{ background: "var(--seal)" }}>
                        ✗ 내 선택
                      </span>
                    )}
                    {answered && !right && cur.task !== "meaning" && (
                      <span className="flex-none text-[12px] font-normal text-muted">{byWord.get(c.key)?.[3]}</span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* 답한 뒤 — 뜻·급수 변화·예문 */}
          {answered && (
            <div className="mt-4 text-left">
              {session.mode === "quiz" && (
                <p
                  role="status"
                  className="mb-3 rounded-xl2 px-3 py-2 text-center text-[13.5px] font-bold"
                  style={{ background: ok ? "var(--jade-soft)" : "var(--seal-soft)", color: ok ? "var(--jade)" : "var(--seal)" }}
                >
                  {ok ? (isNew ? "맞았어요! 내일 한 번 더 확인해요" : "맞았어요! 다음 복습은 더 나중에") : "아쉬워요 — 잠시 뒤 다시 나와요"}
                </p>
              )}
              <p className="text-center text-[18px] font-semibold text-ink">{row[3]}</p>
              <p className="mt-0.5 text-center text-[12.5px] italic text-muted">{row[4]}</p>
              <p className="mt-1.5 text-center text-[12px] font-semibold text-bodytx">{CH_LONG[row[6]](row)}</p>
              {examples.length > 0 && (
                <>
                  <div className="my-3 h-px bg-hairline" />
                  {examples.map((x, k) => (
                    <div key={k} className="mb-2">
                      <p lang="zh" className="whitespace-pre-line font-cn-sans text-[15px] text-ink">
                        {x.z}
                      </p>
                      {x.k && <p className="text-[12.5px] text-bodytx">{x.k}</p>}
                    </div>
                  ))}
                </>
              )}
            </div>
          )}
        </div>

        {/* 다음 / 몰라요·알아요 */}
        {session.mode === "quiz" && answered && (
          <button type="button" onClick={() => advance(session)} className="hsk-btn w-full py-3 text-[15px]">
            {session.idx + 1 < session.q.length ? "다음 카드" : "결과 보기"}
          </button>
        )}
        {session.mode === "flip" && answered && (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => flipGrade(false)}
              className="rounded-xl2 border-2 border-[var(--seal)] bg-[var(--seal-soft)] py-3.5 text-[15px] font-bold text-ink"
            >
              몰라요 <span className="block text-[11px] font-medium text-muted">곧 다시</span>
            </button>
            <button
              type="button"
              onClick={() => flipGrade(true)}
              className="rounded-xl2 border-2 border-[var(--jade)] bg-[var(--jade-soft)] py-3.5 text-[15px] font-bold text-ink"
            >
              알아요 <span className="block text-[11px] font-medium text-muted">{cards[cur.word]?.state === "review" ? "며칠 뒤" : "내일"}</span>
            </button>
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
          <p className="mt-1 text-[15px] font-bold text-ink">
            {session.done.size}장 중 {Math.max(0, session.done.size - session.wrong.size)}장은 한 번에 맞혔어요
          </p>
          {session.wrong.size > 0 && (
            <p lang="zh" className="mt-1 font-cn-sans text-[14px] text-ink">
              다시 볼 단어: {[...session.wrong].join(" · ")}
            </p>
          )}
          <p className="mt-1 text-[12.5px] text-bodytx">틀린 카드는 곧 다시, 맞힌 카드는 내일·며칠 뒤 복습으로 나와요.</p>
        </div>
      )}
      <div className="grid grid-cols-3 gap-2">
        <Stat n={due.length} label="복습 예정" tone="seal" />
        <Stat n={fresh.length} label="새 카드" tone="jade" />
        <Stat n={`${mastered}/${rows.length}`} label={`익힌 새 ${lv}급`} />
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
        <div className="mt-3">
          <Seg
            label="학습 방법"
            options={[
              { value: "quiz", label: "문제로 확인 (추천)" },
              { value: "flip", label: "빠르게 넘기기" },
            ]}
            value={mode}
            onChange={setMode}
          />
          <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
            {mode === "quiz"
              ? "보기 3개 중 고르면 맞고 틀린 결과로 복습 날짜가 정해져요. 맞힐수록 예문 빈칸 → 발음 듣기 → 뜻 보고 한자 고르기로 문제가 바뀌어요."
              : "카드를 뒤집어 보고 몰라요 / 알아요만 눌러요."}
          </p>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <Seg label="한 번에" options={SIZES.map((s) => ({ value: s, label: `${s}장` }))} value={size} onChange={setSize} />
          <button type="button" onClick={start} disabled={!due.length && !fresh.length} className="hsk-btn px-5 py-2.5 disabled:opacity-40">
            {due.length ? `복습 ${Math.min(due.length, Number(size))} + 새 카드로 시작` : fresh.length ? "카드 학습 시작" : "모두 익혔어요"}
          </button>
        </div>
        <p className="mt-2 text-[11.5px] text-muted">&lsquo;익힘&rsquo;은 서로 다른 날 세 번 맞힌 단어예요.</p>
      </div>
      {children}
    </div>
  );
}
