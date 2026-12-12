"use client";

import { useMemo, useState } from "react";
import { Search, RotateCcw } from "lucide-react";
import { useHskData } from "@/lib/hsk-practice/data";
import { pinKey } from "@/lib/hsk-practice/word-info";
import { LoadState, Notice, PageHead, Seg, SpeakButton } from "./ui";
import { useHskProgress } from "@/lib/hsk-practice/use-progress";
import { mock30Minutes, mock30Writes, startMock30, startPartQuiz } from "@/lib/hsk-practice/exam30-quiz";
import type { QuizItem } from "@/lib/hsk-practice/types";
import Exam30Runner from "./Exam30Runner";
import Exam30Picker from "./Exam30Picker";
import Word30Cards from "./Word30Cards";
import Focus30 from "./Focus30";
import { WRITING_TASKS } from "./hsk30-writing";
import { WritingPractice } from "./Hsk30Writing";
import { coverage30, PART30, SEC30_KO, type Classifiable, type PartKey, type Section30 } from "@/lib/hsk-practice/exam30";

// HSK 3.0 시범 화면 — 운영자만 보임(lib/features.ts 'hsk30').
// 2025년 11월 요강의 새 5·6급 단어를 기존(2.0) 급수와 비교하고, 바뀐 시험 구성·새 쓰기 형식을 연습한다.

type Lv = "5" | "6";
type Ch = "all" | "n" | "s" | "u" | "d";
/** [급수, 단어, 병음, 한국어 뜻, 영어 뜻, 기존 급수(0=없음), 변화 n신규 s유지 u상향 d하향] */
type Row = [number, string, string, string, string, number, "n" | "s" | "u" | "d"];

const CH_LABEL: Record<Exclude<Ch, "all">, string> = { n: "신규", s: "유지", u: "상향", d: "하향" };
const CH_DESC: Record<Exclude<Ch, "all">, string> = {
  n: "기존 HSK에 없던 단어",
  s: "기존에도 같은 급수",
  u: "기존엔 더 낮은 급수",
  d: "기존 6급에서 내려옴",
};
const CH_CLS: Record<Exclude<Ch, "all">, string> = {
  n: "bg-seal-soft text-ink",
  s: "bg-surface-2 text-bodytx",
  u: "bg-gold/25 text-ink",
  d: "bg-jade/20 text-ink",
};

const EXAM: Record<Lv, { k: string; old: string; neu: string }[]> = {
  "5": [
    { k: "문항·시간", old: "100문항 · 약 125분", neu: "72문항 · 약 110분" },
    { k: "구성", old: "듣기 45 · 독해 45 · 쓰기 10", neu: "듣기 35 · 독해 35 · 쓰기 2" },
    { k: "쓰기", old: "문장 배열 8 + 작문 2 (80자 안팎)", neu: "작문 2편 (100자 · 200자)" },
    { k: "말하기", old: "HSKK 따로·선택", neu: "같은 급수 말하기 약 23분" },
    { k: "단어(누적)", old: "2,500", neu: "3,600 (5급 새로 1,600)" },
    { k: "손글씨 한자", old: "기준 없음", neu: "550자 써야 함" },
  ],
  "6": [
    { k: "문항·시간", old: "101문항 · 약 140분", neu: "82문항 · 약 125분" },
    { k: "구성", old: "듣기 50 · 독해 50 · 쓰기 1", neu: "듣기 40 · 독해 40 · 쓰기 2" },
    { k: "쓰기", old: "요약 쓰기 1 (400자)", neu: "작문 2편 (150자 · 300자)" },
    { k: "말하기", old: "HSKK 따로·선택", neu: "같은 급수 말하기 약 23분" },
    { k: "단어(누적)", old: "5,000", neu: "5,400 (6급 새로 1,800)" },
    { k: "손글씨 한자", old: "기준 없음", neu: "700자 써야 함" },
  ],
};

const PAGE = 60;

function shuffle<T>(a: T[]): T[] {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

type Tab = "solve" | "cards" | "info";
type Run30 = { kind: "part"; part: PartKey; n: number; near: boolean } | { kind: "mock"; n?: number };

export default function Hsk30Client() {
  const { data, error } = useHskData("hsk30", "hsk30ex", "hsk30focus", "questions", "vocab", "dict", "trend", "idiom", "gloss");
  const { progress, error: progErr, update } = useHskProgress();
  const [lv, setLv] = useState<Lv>("5");
  const [tab, setTabState] = useState<Tab>(() => {
    try {
      const t = typeof window !== "undefined" ? window.localStorage.getItem("hsk30-tab") : null;
      return t === "cards" || t === "info" ? t : "solve";
    } catch {
      return "solve";
    }
  });
  const setTab = (t: Tab) => {
    setTabState(t);
    try {
      window.localStorage.setItem("hsk30-tab", t);
    } catch {
      /* 기억 못 해도 동작 */
    }
  };
  const [run, setRun] = useState<{
    r: Run30;
    items: QuizItem[];
    key: number;
    writing?: { which: 0 | 1; item: unknown }[];
    minutes?: Record<Section30, number>;
  } | null>(null);
  const [write, setWrite] = useState<0 | 1 | null>(null);
  const [cardView, setCardView] = useState<"cards" | "focus">("cards");

  const rows = useMemo(() => ((data?.hsk30.v ?? []) as Row[]).filter((r) => String(r[0]) === lv), [data, lv]);
  const words = useMemo(
    () => (data ? { vocab: data.vocab, dict: data.dict, trend: data.trend, idiom: data.idiom, gloss: data.gloss, questions: data.questions } : null),
    [data],
  );

  if (!data || !progress || !words) return <LoadState error={error ?? progErr} />;
  const bank = data.questions;

  const begin = (r: Run30) => {
    const lvN = lv === "6" ? 6 : 5;
    const items = r.kind === "part" ? startPartQuiz(bank, r.part, r.n, r.near) : startMock30(bank, lvN, r.n);
    if (!items.length) return;
    if (r.kind === "mock") {
      // 실제 시험 비율대로 쓰기 문항을 넣고, 영역별 시험 시간(미니는 문항 비율만큼)으로 타이머를 건다
      const ws = mock30Writes(r.n);
      const writing = ws.map((which) => {
        const pool = WRITING_TASKS[lv][which].items;
        return { which, item: pool[Math.floor(Math.random() * pool.length)] as unknown };
      });
      setRun({ r, items, key: Date.now(), writing, minutes: mock30Minutes(lvN, r.n, ws) });
    } else setRun({ r, items, key: Date.now() });
    window.scrollTo(0, 0);
  };

  if (run) {
    const p = run.r.kind === "part" ? PART30[run.r.part] : null;
    const title = p ? `새 ${p.lv}급 ${SEC30_KO[p.sec]} ${p.no}부분 · ${p.name}` : `새 ${lv}급 ${run.r.kind === "mock" && run.r.n ? `미니 모의고사 ${run.r.n}` : "정식 모의고사"}`;
    return (
      <Exam30Runner
        key={run.key}
        items={run.items}
        title={title}
        mock={run.r.kind === "mock"}
        lv={lv}
        writing={run.writing}
        minutes={run.minutes}
        progress={progress}
        update={update}
        onExit={() => setRun(null)}
        onRetry={() => begin(run.r)}
      />
    );
  }

  if (write !== null) {
    return (
      <div className="space-y-3">
        <button
          type="button"
          onClick={() => setWrite(null)}
          className="rounded-lg border border-line2 bg-raise px-2.5 py-1 text-[12px] font-semibold text-bodytx hover:text-ink"
        >
          ← HSK 3.0으로
        </button>
        <WritingPractice key={`${lv}-${write}`} lv={lv} part={write} />
      </div>
    );
  }

  const TABS: { k: Tab; label: string; icon: string }[] = [
    { k: "solve", label: "문제 풀기", icon: "📝" },
    { k: "cards", label: "단어 카드", icon: "🀄" },
    { k: "info", label: "시험 안내", icon: "ℹ️" },
  ];

  return (
    <div className="space-y-4">
      <PageHead eyebrow="HSK 3.0 · 시범" title="새 HSK 5·6급" sub="새 시험지 순서대로 듣기·독해·쓰기·모의고사를 풀고, 새 급수 단어를 카드로 익혀요." />
      {progErr && <Notice>{progErr}</Notice>}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Seg
          label="급수"
          options={[
            { value: "5", label: "새 5급" },
            { value: "6", label: "새 6급" },
          ]}
          value={lv}
          onChange={setLv}
        />
        <div role="tablist" aria-label="HSK 3.0 메뉴" className="grid flex-1 grid-cols-3 gap-1 rounded-xl2 bg-surface-2 p-1 sm:max-w-[420px]">
          {TABS.map((t) => (
            <button
              key={t.k}
              type="button"
              role="tab"
              aria-selected={tab === t.k}
              onClick={() => setTab(t.k)}
              className={`rounded-lg px-1 py-2 text-[13px] font-bold transition-colors ${tab === t.k ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink"}`}
            >
              <span aria-hidden>{t.icon}</span> {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === "solve" && (
        <Exam30Picker
          bank={bank}
          lv={lv}
          onStart={(part, n, near) => begin({ kind: "part", part, n, near })}
          onMock={(_l, n) => begin({ kind: "mock", n })}
          onWrite={(_l, part) => {
            setWrite(part);
            window.scrollTo(0, 0);
          }}
        />
      )}

      {tab === "cards" && (
        <>
          <Seg
            label="단어 학습"
            options={[
              { value: "cards", label: "단어 카드" },
              { value: "focus", label: "📌 시험 전 꼭 볼 단어" },
            ]}
            value={cardView}
            onChange={setCardView}
          />
          {cardView === "focus" && <Focus30 sets={data.hsk30focus.sets} progress={progress} update={update} />}
          {cardView === "cards" && <Word30Cards key={lv} rows={rows} lv={lv} progress={progress} update={update} words={words} ownEx={data.hsk30ex.ex}>
            <WordList rows={rows} lv={lv} />
            <WordQuiz key={`q-${lv}`} pool={rows.filter((r) => r[3])} label="전체" lv={lv} />
          </Word30Cards>}
        </>
      )}

      {tab === "info" && (
        <>
          <section aria-labelledby="h30-exam" className="rounded-xl3 border border-hairline bg-surface p-4">
            <h2 id="h30-exam" className="text-[16px] font-bold text-ink">
              {lv}급 시험, 이렇게 바뀌어요
            </h2>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr className="text-[12px] text-muted">
                    <th className="py-1.5 pr-3 font-semibold">항목</th>
                    <th className="py-1.5 pr-3 font-semibold">기존 HSK 2.0</th>
                    <th className="py-1.5 font-semibold">새 HSK 3.0</th>
                  </tr>
                </thead>
                <tbody>
                  {EXAM[lv].map((e) => (
                    <tr key={e.k} className="border-t border-hairline">
                      <td className="py-2 pr-3 font-semibold text-ink">{e.k}</td>
                      <td className="py-2 pr-3 text-bodytx">{e.old}</td>
                      <td className="py-2 font-semibold text-ink">{e.neu}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
              문항 수·시간은 공식 샘플(2025-12)과 공개 요강을 정리한 값이에요. 새 시험의 점수 체계·합격선은 아직 공식 발표가 없어요.
            </p>
          </section>
          <Coverage30 lv={lv} />
          <p className="text-[11.5px] leading-relaxed text-muted">단어 출처: {data.hsk30.src}. 한국어 뜻은 대표 뜻만 적었어요.</p>
        </>
      )}
    </div>
  );
}

/** 새 급수 단어 목록(찾기) — 단어 카드 탭 아래, 접어 둔다 */
function WordList({ rows, lv }: { rows: Row[]; lv: Lv }) {
  const [openList, setOpenList] = useState(false);
  const [ch, setCh] = useState<Ch>("all");
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const counts = useMemo(() => {
    const c = { all: rows.length, n: 0, s: 0, u: 0, d: 0 };
    rows.forEach((r) => c[r[6]]++);
    return c;
  }, [rows]);
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    const qk = pinKey(s);
    return rows.filter((r) => {
      if (ch !== "all" && r[6] !== ch) return false;
      if (!s) return true;
      return r[1].includes(s) || r[2].toLowerCase().includes(s) || (!!qk && pinKey(r[2]).includes(qk)) || r[3].includes(s) || r[4].toLowerCase().includes(s);
    });
  }, [rows, ch, q]);
  return (
    <section aria-labelledby="h30-words" className="rounded-xl3 border border-hairline bg-surface p-4">
      <button type="button" aria-expanded={openList} onClick={() => setOpenList(!openList)} className="flex w-full items-center justify-between text-left">
        <h2 id="h30-words" className="text-[15px] font-bold text-ink">
          새 {lv}급 단어 목록 {counts.all.toLocaleString()}개
        </h2>
        <span className="text-[12.5px] font-semibold text-muted">{openList ? "접기 ▲" : "찾아보기 ▼"}</span>
      </button>
      {openList && (
        <div className="mt-3 space-y-3">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {(["n", "s", "u", "d"] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  setCh(ch === k ? "all" : k);
                  setLimit(PAGE);
                }}
                aria-pressed={ch === k}
                disabled={counts[k] === 0}
                className={`rounded-xl2 border px-3 py-2 text-left transition-colors disabled:opacity-40 ${ch === k ? "border-focus bg-surface" : "border-hairline bg-surface hover:border-line2"}`}
              >
                <span className="block text-[12px] font-semibold text-muted">{CH_LABEL[k]}</span>
                <span className="block text-[18px] font-bold tabular-nums text-ink">{counts[k].toLocaleString()}</span>
                <span className="block text-[11px] text-muted">{CH_DESC[k]}</span>
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 rounded-xl2 border border-line2 bg-surface px-3 py-2.5 focus-within:border-focus">
            <Search size={16} className="text-muted" aria-hidden />
            <input
              id="hsk30-search"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setLimit(PAGE);
              }}
              placeholder="한자 · 병음(성조 없이도) · 뜻"
              className="min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-muted"
            />
          </label>
          <ul className="overflow-hidden rounded-xl3 border border-hairline bg-surface">
            {list.slice(0, limit).map((r) => (
              <li key={r[1]} className="flex items-center gap-3 border-b border-hairline px-3.5 py-2.5 last:border-b-0">
                <span lang="zh" className="w-[4.5em] flex-none font-cn-sans text-[18px] text-ink">
                  {r[1]}
                </span>
                <span className="min-w-0 flex-1 text-[13px]">
                  <span className="hsk-pinyin">{r[2]}</span> <span className="text-bodytx">{r[3] || r[4]}</span>
                </span>
                <span className="flex flex-none flex-col items-end gap-1">
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${CH_CLS[r[6]]}`}>{CH_LABEL[r[6]]}</span>
                  <span className="text-[11px] tabular-nums text-muted">{r[5] ? `기존 ${r[5]}급` : "기존 없음"}</span>
                </span>
                <SpeakButton text={r[1]} label="듣기" small className="hidden sm:inline-flex" />
              </li>
            ))}
            {list.length === 0 && <li className="px-3.5 py-6 text-center text-[13px] text-muted">맞는 단어가 없어요.</li>}
          </ul>
          {list.length > limit && (
            <button
              type="button"
              onClick={() => setLimit(limit + PAGE * 2)}
              className="w-full rounded-xl2 border border-line2 bg-surface py-2.5 text-[13px] font-semibold text-bodytx hover:text-ink"
            >
              더 보기 ({(list.length - limit).toLocaleString()}개 남음)
            </button>
          )}
        </div>
      )}
    </section>
  );
}

/** 3.0 시험지 파트별로 지금 문제은행에 문항이 얼마나 있는지 — 3.0 형식 그대로 / 옛 형식이지만 그 파트 연습용 */
function Coverage30({ lv }: { lv: Lv }) {
  const { data } = useHskData("questions");
  const cov = useMemo(() => (data ? coverage30(data.questions as unknown as Record<string, Classifiable[]>) : null), [data]);
  if (!cov) return null;
  const n = Number(lv);
  const rows = cov.rows.filter((r) => r.part.lv === n);
  const writeCount = (no: number) => WRITING_TASKS[lv][no - 1].items.length;
  return (
    <section aria-labelledby="h30-cov" className="rounded-xl3 border border-hairline bg-surface p-4">
      <h2 id="h30-cov" className="text-[16px] font-bold text-ink">
        {lv}급 시험지 파트와 지금 문제은행
      </h2>
      <p className="mt-1 text-[12.5px] leading-relaxed text-bodytx">
        공식 샘플(2025-12)의 파트 순서예요. <b>3.0 형식</b>은 그 파트 문제 모양 그대로, <b>연습용</b>은 같은 능력을 연습하지만 옛 시험(2.0) 모양인 문항이에요.
      </p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[520px] text-left text-[13px]">
          <thead>
            <tr className="text-[12px] text-muted">
              <th className="py-1.5 pr-3 font-semibold">파트</th>
              <th className="py-1.5 pr-3 font-semibold">문항 번호</th>
              <th className="py-1.5 pr-3 text-right font-semibold">시험 문항</th>
              <th className="py-1.5 pr-3 text-right font-semibold">3.0 형식</th>
              <th className="py-1.5 text-right font-semibold">연습용</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ part: p, fit, near }) => {
              const have = p.sec === "write" ? writeCount(p.no) : fit;
              const short = have < p.count;
              return (
                <tr key={p.key} className="border-t border-hairline align-top">
                  <td className="py-2 pr-3">
                    <span className="font-semibold text-ink">
                      {SEC30_KO[p.sec]} {p.no}부분 · {p.name}
                    </span>
                    <span className="block text-[11.5px] text-muted">{p.desc}</span>
                  </td>
                  <td className="py-2 pr-3 tabular-nums text-bodytx">{p.nums[0] === p.nums[1] ? `${p.nums[0]}번` : `${p.nums[0]}–${p.nums[1]}번`}</td>
                  <td className="py-2 pr-3 text-right tabular-nums text-bodytx">{p.count}</td>
                  <td className={`py-2 pr-3 text-right font-semibold tabular-nums ${short ? "text-seal" : "text-ink"}`}>
                    {have}
                    {p.sec === "write" && <span className="font-normal text-muted"> 주제</span>}
                  </td>
                  <td className="py-2 text-right tabular-nums text-bodytx">{p.sec === "write" ? "—" : near || "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
        빨간 숫자는 시험 1회분보다 적은 파트예요. 문장 배열은 다섯 문장 한 세트를 답칸 5개로 셌어요. 3.0에서 빠진 2.0 형식(병문 판별·어순 배열 문장 완성) {cov.old}문항은 문법 연습으로 남겨 두고, 2.0 기출 원문은 {cov.past20}문항이에요.
      </p>
    </section>
  );
}

function WordQuiz({ pool, label, lv }: { pool: Row[]; label: string; lv: Lv }) {
  const make = () =>
    shuffle(pool)
      .slice(0, 10)
      .map((r) => {
        const wrong = shuffle(pool.filter((x) => x[1] !== r[1] && x[3] !== r[3])).slice(0, 3);
        return { r, opts: shuffle([r, ...wrong]) };
      });
  const [qs, setQs] = useState(make);
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<string | null>(null);
  const [score, setScore] = useState(0);

  if (pool.length < 4) return null;
  const done = i >= qs.length;
  const cur = qs[i];

  return (
    <section aria-labelledby="h30-quiz" className="rounded-xl3 border border-hairline bg-surface p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 id="h30-quiz" className="text-[16px] font-bold text-ink">
          뜻 고르기 · 새 {lv}급 {label} 10문항
        </h2>
        <button
          type="button"
          onClick={() => {
            setQs(make());
            setI(0);
            setPick(null);
            setScore(0);
          }}
          className="inline-flex items-center gap-1 text-[12px] font-semibold text-muted hover:text-ink"
        >
          <RotateCcw size={13} aria-hidden /> 새로 뽑기
        </button>
      </div>
      {done ? (
        <p className="mt-4 text-[15px] text-ink">
          {qs.length}문항 중 <b className="tabular-nums">{score}</b>개 맞혔어요.
        </p>
      ) : (
        <div className="mt-3">
          <p className="text-[12px] tabular-nums text-muted">
            {i + 1} / {qs.length}
          </p>
          <p lang="zh" className="mt-1 font-cn-sans text-[30px] text-ink">
            {cur.r[1]}
          </p>
          {pick && <p className="hsk-pinyin text-[13px]">{cur.r[2]}</p>}
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {cur.opts.map((o) => {
              const right = o[1] === cur.r[1];
              const mine = pick === o[1];
              // 기본 색 클래스와 정답·오답 색이 겹치면 기본 색이 이기므로 상태별로 따로 준다
              const look = !pick
                ? "border-line2 bg-raise hover:border-focus"
                : right
                  ? "border-2 border-[var(--jade)] bg-[var(--jade-soft)] font-semibold"
                  : mine
                    ? "border-2 border-[var(--seal)] bg-[var(--seal-soft)]"
                    : "border-line2 bg-raise opacity-50";
              return (
                <button
                  key={o[1]}
                  type="button"
                  disabled={!!pick}
                  aria-label={pick ? `${o[3]}${right ? " (정답)" : mine ? " (내 선택, 오답)" : ""}` : o[3]}
                  onClick={() => {
                    setPick(o[1]);
                    if (right) setScore((s) => s + 1);
                  }}
                  className={`flex items-center justify-between gap-2 rounded-xl2 border px-3 py-2.5 text-left text-[14px] text-ink transition-colors ${look}`}
                >
                  <span className="min-w-0 flex-1">{o[3]}</span>
                  {pick && right && (
                    <span className="flex-none rounded-full px-2 py-0.5 text-[11.5px] font-bold text-white" style={{ background: "var(--jade)" }}>
                      ✓ 정답
                    </span>
                  )}
                  {pick && mine && !right && (
                    <span className="flex-none rounded-full px-2 py-0.5 text-[11.5px] font-bold text-white" style={{ background: "var(--seal)" }}>
                      ✗ 내 선택
                    </span>
                  )}
                  {pick && !right && (
                    <span lang="zh" className="flex-none font-cn-sans text-[12px] text-muted">
                      {o[1]}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {pick && (
            <p
              role="status"
              className="mt-3 rounded-xl2 px-3 py-2 text-[13.5px] text-ink"
              style={{ background: pick === cur.r[1] ? "var(--jade-soft)" : "var(--seal-soft)" }}
            >
              <b style={{ color: pick === cur.r[1] ? "var(--jade)" : "var(--seal)" }}>{pick === cur.r[1] ? "맞았어요!" : "아쉬워요."}</b>{" "}
              <span lang="zh" className="font-cn-sans">
                {cur.r[1]}
              </span>{" "}
              <span className="hsk-pinyin">{cur.r[2]}</span> = {cur.r[3]}
            </p>
          )}
          {pick && (
            <button
              type="button"
              onClick={() => {
                setI(i + 1);
                setPick(null);
              }}
              className="mt-3 rounded-full bg-ink px-4 py-2 text-[13px] font-semibold text-surface"
            >
              {i + 1 < qs.length ? "다음" : "결과 보기"}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
