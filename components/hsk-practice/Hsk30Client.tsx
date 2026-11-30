"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Search, RotateCcw } from "lucide-react";
import { useHskData } from "@/lib/hsk-practice/data";
import { pinKey } from "@/lib/hsk-practice/word-info";
import { LoadState, PageHead, Seg, SpeakButton } from "./ui";
import { WRITING_MIN, WRITING_QNO, WRITING_TASKS, type AppTask, type PicStory } from "./hsk30-writing";
import { WRITING_PICS } from "./hsk30-pics";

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

const TARGETS = WRITING_MIN;
const PAGE = 60;

const hanCount = (s: string) => (s.match(/[㐀-鿿]/g) ?? []).length;
function shuffle<T>(a: T[]): T[] {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

export default function Hsk30Client() {
  const { data, error } = useHskData("hsk30");
  const [lv, setLv] = useState<Lv>("5");
  const [ch, setCh] = useState<Ch>("n");
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(PAGE);

  const rows = useMemo(() => ((data?.hsk30.v ?? []) as Row[]).filter((r) => String(r[0]) === lv), [data, lv]);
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

  if (!data) return <LoadState error={error} />;

  return (
    <div className="space-y-5">
      <PageHead
        eyebrow="HSK 3.0 · 시범"
        title="새 HSK 5·6급 준비"
        sub="2026년 12월 13일부터 바뀌는 HSK 기준으로 단어와 시험 구성을 미리 봐요. 운영자 계정에만 보이는 시범 화면이에요."
      />

      <Seg
        label="급수"
        options={[
          { value: "5", label: "새 5급" },
          { value: "6", label: "새 6급" },
        ]}
        value={lv}
        onChange={(v) => {
          setLv(v);
          setLimit(PAGE);
        }}
      />

      {/* 시험 구성 비교 */}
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
          문항 수·시간은 학습 사이트들이 공개 요강과 시범 시험을 정리한 값이에요. 새 시험의 점수 체계·합격선은 아직 공식 발표가 없어요.
        </p>
      </section>

      {/* 단어 */}
      <section aria-labelledby="h30-words" className="space-y-3">
        <h2 id="h30-words" className="text-[16px] font-bold text-ink">
          새 {lv}급 단어 {counts.all.toLocaleString()}개
        </h2>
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
              className={`rounded-xl2 border px-3 py-2 text-left transition-colors disabled:opacity-40 ${
                ch === k ? "border-focus bg-surface" : "border-hairline bg-surface hover:border-line2"
              }`}
            >
              <span className="block text-[12px] font-semibold text-muted">{CH_LABEL[k]}</span>
              <span className="block text-[20px] font-bold tabular-nums text-ink">{counts[k].toLocaleString()}</span>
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
        <p className="text-[12px] text-muted">
          {ch === "all" ? "전체" : CH_LABEL[ch]} {list.length.toLocaleString()}개
          {ch !== "all" && (
            <button type="button" className="ml-2 underline" onClick={() => setCh("all")}>
              전체 보기
            </button>
          )}
        </p>
        <ul className="overflow-hidden rounded-xl3 border border-hairline bg-surface">
          {list.slice(0, limit).map((r) => (
            <li key={r[1]} className="flex items-center gap-3 border-b border-hairline px-3.5 py-2.5 last:border-b-0">
              <span lang="zh" className="w-[4.5em] flex-none font-cn-sans text-[18px] text-ink">
                {r[1]}
              </span>
              <span className="min-w-0 flex-1 text-[13px]">
                <span className="hsk-pinyin">{r[2]}</span>{" "}
                {r[3] ? (
                  <span className="text-bodytx">{r[3]}</span>
                ) : (
                  <span className="italic text-muted" title="한국어 뜻 준비 중 — 영어 사전 뜻">
                    {r[4]}
                  </span>
                )}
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
      </section>

      <WordQuiz key={`${lv}-${ch}`} pool={(ch === "all" ? rows : rows.filter((r) => r[6] === ch)).filter((r) => r[3])} label={ch === "all" ? "전체" : CH_LABEL[ch]} lv={lv} />

      <WritingPractice key={lv} lv={lv} />

      <p className="text-[11.5px] leading-relaxed text-muted">출처: {data.hsk30.src}. 한국어 뜻은 대표 뜻만 적었어요.</p>
    </div>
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
              const state = !pick ? "" : right ? "border-jade bg-jade/15" : pick === o[1] ? "border-seal bg-seal-soft" : "opacity-60";
              return (
                <button
                  key={o[1]}
                  type="button"
                  disabled={!!pick}
                  onClick={() => {
                    setPick(o[1]);
                    if (right) setScore((s) => s + 1);
                  }}
                  className={`rounded-xl2 border border-line2 bg-raise px-3 py-2.5 text-left text-[14px] text-ink ${state}`}
                >
                  {o[3]}
                </button>
              );
            })}
          </div>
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

function WritingPractice({ lv }: { lv: Lv }) {
  const [which, setWhich] = useState<0 | 1>(0);
  const [t, setT] = useState(0);
  const [text, setText] = useState("");
  const [hint, setHint] = useState(false);
  const task = WRITING_TASKS[lv][which];
  const item = task.items[t % task.items.length];
  const target = TARGETS[lv][which];
  const n = hanCount(text);
  const pct = Math.min(100, Math.round((n / target) * 100));
  const next = () => {
    setT((x) => (x + 1 + Math.floor(Math.random() * (task.items.length - 1))) % task.items.length);
    setHint(false);
  };

  let prompt: ReactNode;
  if (typeof item === "string") {
    prompt = <p className="font-cn-sans text-[15px] leading-relaxed text-ink">{item}</p>;
  } else if ("who" in item) {
    const st = item as PicStory;
    prompt = (
      <>
        <p className="font-cn-sans text-[15px] leading-relaxed text-ink">{task.guide!.replace("{who}", st.who)}</p>
        <div className="mx-auto mt-3 grid max-w-[460px] grid-cols-2 gap-2.5">
          {st.p.map((x, j) => (
            <div key={j} className="relative aspect-[24/17] overflow-hidden rounded-sm border-[1.5px] border-[#555] bg-white">
              <span className="absolute left-1.5 top-0.5 text-[11px] font-bold text-[#555]">{j + 1}</span>
              {WRITING_PICS[st.who]?.[j] ? (
                // 직접 그린 정적 SVG(사용자 입력 아님)
                <div className="h-full w-full [&>svg]:h-full [&>svg]:w-full" aria-label={`${j + 1}번 그림`} dangerouslySetInnerHTML={{ __html: WRITING_PICS[st.who][j] }} />
              ) : (
                <span className="flex h-full items-center justify-center text-[32px]" aria-hidden>
                  {x[0]}
                </span>
              )}
            </div>
          ))}
        </div>
        <button type="button" onClick={() => setHint(!hint)} className="mt-2 text-[12.5px] font-semibold text-muted hover:text-ink">
          {hint ? "▾ 장면 힌트 접기" : "▸ 장면 힌트 보기"}
        </button>
        {hint && (
          <ol className="mt-1 list-decimal pl-5 font-cn-sans text-[13px] leading-7 text-bodytx">
            {st.p.map((x, j) => (
              <li key={j}>{x[1]}</li>
            ))}
          </ol>
        )}
      </>
    );
  } else {
    const ap = item as AppTask;
    prompt = (
      <>
        <p className="font-cn-sans text-[15px] leading-relaxed text-ink">
          {ap.s}请根据要求，写一则{ap.t}，字数不少于150字。
        </p>
        <ul className="mt-2 list-disc pl-5 font-cn-sans text-[14px] leading-7 text-ink">
          {ap.r.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </>
    );
  }

  return (
    <section aria-labelledby="h30-write" className="rounded-xl3 border border-hairline bg-surface p-4">
      <h2 id="h30-write" className="text-[16px] font-bold text-ink">
        새 {lv}급 쓰기 연습
      </h2>
      <p className="mt-1 text-[13px] text-bodytx">
        공식 샘플 형식이에요: 1부분 {WRITING_TASKS[lv][0].kind}({TARGETS[lv][0]}자 이상) · 2부분 {WRITING_TASKS[lv][1].kind}({TARGETS[lv][1]}자 이상).
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Seg
          label="부분"
          options={[
            { value: "0", label: `1부분 · ${TARGETS[lv][0]}자` },
            { value: "1", label: `2부분 · ${TARGETS[lv][1]}자` },
          ]}
          value={String(which) as "0" | "1"}
          onChange={(v) => {
            setWhich(v === "1" ? 1 : 0);
            setT(0);
            setHint(false);
          }}
        />
        <button type="button" onClick={next} className="rounded-xl border border-line2 bg-surface-2 px-3 text-[13px] font-semibold text-bodytx hover:text-ink">
          다른 주제
        </button>
      </div>
      <p className="mt-3 text-[12px] font-bold text-seal">
        {which + 1}부분 · {task.kind} <span className="font-semibold text-muted">{task.ko}</span>
      </p>
      <div lang="zh" className="mt-2 rounded-xl2 bg-surface-2 px-3.5 py-3">
        <div className="flex items-baseline gap-3 border-b border-line2 pb-1.5">
          <b className="font-cn-sans text-[16px] tracking-[2px] text-ink">三、书 写</b>
          <span className="text-[13px] text-bodytx">第{which === 0 ? "一" : "二"}部分</span>
        </div>
        <p className="mb-1 mt-2 text-[14px] font-bold text-ink">第{WRITING_QNO[lv][which]}题</p>
        {prompt}
      </div>
      <label htmlFor="hsk30-writing" className="sr-only">
        작문
      </label>
      <textarea
        id="hsk30-writing"
        lang="zh"
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={7}
        placeholder="여기에 중국어로 써 보세요."
        className="mt-3 w-full rounded-xl2 border border-line2 bg-raise px-3 py-2.5 font-cn-sans text-[15px] text-ink outline-none focus:border-focus"
      />
      <div className="mt-2 flex items-center gap-3">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2" aria-hidden>
          <div className={`h-full rounded-full ${n >= target ? "bg-jade" : "bg-gold"}`} style={{ width: `${pct}%` }} />
        </div>
        <span className="text-[12.5px] font-semibold tabular-nums text-ink">
          {n} / {target}자
        </span>
      </div>
      <ul className="mt-3 space-y-1 text-[12.5px] text-bodytx">
        {task.tips.map((x) => (
          <li key={x}>☐ {x}</li>
        ))}
      </ul>
    </section>
  );
}
