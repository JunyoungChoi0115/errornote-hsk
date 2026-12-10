"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Search, RotateCcw } from "lucide-react";
import { useHskData } from "@/lib/hsk-practice/data";
import { pinKey } from "@/lib/hsk-practice/word-info";
import { LoadState, PageHead, Seg, SpeakButton } from "./ui";
import { WRITING_MIN, WRITING_QNO, WRITING_TASKS, type AppTask, type PicStory } from "./hsk30-writing";
import { WRITING_PICS } from "./hsk30-pics";
import { applyAll, checkEssay, type EssayIssue, type EssayResult } from "./essay-check";
import { coverage30, SEC30_KO, type Classifiable } from "@/lib/hsk-practice/exam30";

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

      <Coverage30 lv={lv} />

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
  const [res, setRes] = useState<EssayResult | null>(null);
  const [checkedText, setCheckedText] = useState("");
  const [saveMsg, setSaveMsg] = useState("");
  const [logKey, setLogKey] = useState(0);
  const task = WRITING_TASKS[lv][which];
  const item = task.items[t % task.items.length];
  const target = TARGETS[lv][which];
  const n = hanCount(text);
  const pct = Math.min(100, Math.round((n / target) * 100));
  const next = () => {
    setT((x) => (x + 1 + Math.floor(Math.random() * (task.items.length - 1))) % task.items.length);
    setHint(false);
    setRes(null);
    setSaveMsg("");
  };
  const runCheck = (src = text) => {
    const r = checkEssay(lv, which, item as PicStory | AppTask | string, src, target, task.tips);
    setRes(r);
    setCheckedText(src);
    setSaveMsg("");
    return r;
  };
  const fixOne = (iss: EssayIssue) => {
    if (iss.replace === undefined || checkedText !== text) return;
    if (text.slice(iss.index, iss.index + iss.text.length) !== iss.text) return;
    const nt = text.slice(0, iss.index) + iss.replace + text.slice(iss.index + iss.text.length);
    setText(nt);
    runCheck(nt);
  };
  const fixAll = () => {
    if (!res || checkedText !== text) return;
    let cur = text;
    let r = res;
    for (let k = 0; k < 3; k++) {
      const nt = applyAll(cur, r.issues);
      if (nt === cur) break;
      cur = nt;
      r = checkEssay(lv, which, item as PicStory | AppTask | string, cur, target, task.tips);
    }
    setText(cur);
    runCheck(cur);
  };
  const promptText = typeof item === "string" ? item : "who" in item ? `看图写故事 · ${(item as PicStory).who}：${(item as PicStory).p.map((x) => x[1]).join(" → ")}` : `${(item as AppTask).t} · ${(item as AppTask).s}`;
  const save = async () => {
    if (!text.trim()) return;
    const r = checkedText === text && res ? res : runCheck();
    setSaveMsg("저장 중…");
    try {
      const resp = await fetch("/api/hsk30/essays", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          level: Number(lv),
          part: which + 1,
          kind: task.kind,
          prompt: promptText,
          body: text,
          char_count: r.count,
          target,
          checks: r.checks,
          issues: r.issues.map(({ id, level, title, why, fix, text: tx, index, replace }) => ({ id, level, title, why, fix, text: tx, index, replace })),
          revised: applyAll(text, r.issues) !== text ? applyAll(text, r.issues) : null,
        }),
      });
      const j = (await resp.json().catch(() => ({}))) as { error?: string };
      if (!resp.ok) throw new Error(j.error || "저장하지 못했어요.");
      setSaveMsg("저장했어요. 아래 '내 작문·첨삭 기록'에서 다시 볼 수 있어요.");
      setLogKey((k) => k + 1);
    } catch (e) {
      setSaveMsg(e instanceof Error ? e.message : "저장하지 못했어요.");
    }
  };
  const stale = !!res && checkedText !== text;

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
            setRes(null);
            setSaveMsg("");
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
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => runCheck()} disabled={!text.trim()} className="rounded-full bg-ink px-4 py-2 text-[13px] font-semibold text-surface disabled:opacity-40">
          {res && !stale ? "다시 검사" : "검사·첨삭하기"}
        </button>
        <button type="button" onClick={save} disabled={!text.trim()} className="rounded-full border border-line2 bg-raise px-4 py-2 text-[13px] font-semibold text-ink disabled:opacity-40">
          첨삭과 함께 저장
        </button>
        {saveMsg && <span className="self-center text-[12.5px] text-bodytx">{saveMsg}</span>}
      </div>
      {stale && <p className="mt-2 text-[12px] text-muted">글을 고쳤어요. &lsquo;다시 검사&rsquo;를 누르면 첨삭이 새로 나와요.</p>}
      <ul className="mt-3 space-y-1.5 text-[12.5px]">
        {(res && !stale ? res.checks : task.tips.map((tip) => ({ tip, ok: false, note: "" }))).map((c, i) => (
          <li key={i} className="flex gap-2">
            <span className={`w-4 flex-none font-bold ${!res || stale ? "text-muted" : c.ok ? "text-jade" : "text-seal"}`}>{!res || stale ? "☐" : c.ok ? "✓" : "✗"}</span>
            <span className="min-w-0">
              <span className="text-ink">{c.tip}</span>
              {c.note && <span className="block text-muted">{c.note}</span>}
            </span>
          </li>
        ))}
      </ul>
      {res && !stale && <EssayFeedback text={checkedText} res={res} target={target} onFix={fixOne} onFixAll={fixAll} />}
      <EssayLog key={`${lv}-${logKey}`} lv={lv} />
    </section>
  );
}

/** 글 위에 의심 부분을 표시(번호) */
function Marked({ text, issues }: { text: string; issues: EssayIssue[] }) {
  const parts: ReactNode[] = [];
  let at = 0;
  issues.forEach((iss, k) => {
    if (iss.index < at || text.slice(iss.index, iss.index + iss.text.length) !== iss.text) return;
    if (iss.index > at) parts.push(text.slice(at, iss.index));
    parts.push(
      <mark key={k} className={`rounded px-0.5 ${iss.level === "error" ? "bg-seal-soft text-ink underline decoration-seal decoration-wavy" : "bg-gold/25 text-ink"}`}>
        {iss.text}
        <sup className="ml-0.5 font-sans text-[10px] font-bold text-seal">{k + 1}</sup>
      </mark>,
    );
    at = iss.index + iss.text.length;
  });
  parts.push(text.slice(at));
  return <p className="whitespace-pre-wrap font-cn-sans text-[15px] leading-8 text-ink">{parts}</p>;
}

function EssayFeedback({ text, res, target, onFix, onFixAll }: { text: string; res: EssayResult; target: number; onFix: (i: EssayIssue) => void; onFixAll: () => void }) {
  const okN = res.checks.filter((c) => c.ok).length;
  const fixable = res.issues.filter((i) => i.replace !== undefined).length;
  return (
    <div className="mt-4 rounded-xl2 border border-line2 bg-raise p-3.5">
      <div className="flex flex-wrap gap-1.5 text-[12px] font-semibold">
        <span className={`rounded-full px-2.5 py-1 ${res.enough ? "bg-jade/20 text-ink" : "bg-seal-soft text-ink"}`}>
          분량 {res.count}/{target}자 {res.enough ? "✓" : "부족"}
        </span>
        <span className="rounded-full bg-surface-2 px-2.5 py-1 text-ink">형식 규칙 {okN}/{res.checks.length}</span>
        <span className="rounded-full bg-surface-2 px-2.5 py-1 text-ink">
          고칠 곳 {res.issues.length} (오류 {res.issues.filter((i) => i.level === "error").length})
        </span>
      </div>
      <p className="mt-3 text-[12px] font-bold text-muted">첨삭 (밑줄: 오류 · 노란색: 어색함)</p>
      <div className="mt-1 rounded-lg bg-surface px-3 py-2" lang="zh">
        <Marked text={text} issues={res.issues} />
      </div>
      {res.issues.length === 0 ? (
        <p className="mt-3 text-[13px] text-bodytx">규칙으로 찾을 수 있는 문법·표현 문제는 없어요. 규칙에 없는 오류는 못 잡으니, 위 형식 점검도 함께 확인해 주세요.</p>
      ) : (
        <>
          <ol className="mt-3 space-y-2.5">
            {res.issues.map((iss, k) => (
              <li key={k} className="rounded-lg border border-hairline bg-surface px-3 py-2.5 text-[13px]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-bold text-seal">{k + 1}</span>
                  <span className={`rounded px-1.5 py-0.5 text-[10.5px] font-bold ${iss.level === "error" ? "bg-seal-soft text-ink" : "bg-gold/25 text-ink"}`}>{iss.level === "error" ? "오류" : "어색함"}</span>
                  <b className="text-ink">{iss.title}</b>
                </div>
                <p className="mt-1 text-bodytx">
                  <span lang="zh" className="font-cn-sans text-ink line-through decoration-seal/60">{iss.text}</span>
                  {iss.replace !== undefined && (
                    <>
                      {" → "}
                      <span lang="zh" className="font-cn-sans font-semibold text-jade-dark">{iss.replace || "(삭제)"}</span>
                    </>
                  )}
                </p>
                <p className="mt-1 text-muted">
                  {iss.why} <span className="text-bodytx">고치는 법: {iss.fix}</span>
                </p>
                {iss.replace !== undefined && (
                  <button type="button" onClick={() => onFix(iss)} className="mt-1.5 rounded-full border border-line2 px-3 py-1 text-[12px] font-semibold text-ink hover:border-focus">
                    이렇게 고치기
                  </button>
                )}
              </li>
            ))}
          </ol>
          {fixable > 1 && (
            <button type="button" onClick={onFixAll} className="mt-3 rounded-full bg-jade px-4 py-2 text-[13px] font-semibold text-white">
              바로 고칠 수 있는 {fixable}곳 모두 고치기
            </button>
          )}
        </>
      )}
      <p className="mt-3 text-[11.5px] leading-relaxed text-muted">무료 규칙 기반 첨삭이라 &lsquo;의심&rsquo;으로 보여 줘요. 규칙에 없는 오류는 잡지 못해요.</p>
    </div>
  );
}

interface SavedEssay {
  id: string;
  level: number;
  part: number;
  kind: string;
  prompt: string;
  body: string;
  char_count: number;
  target: number;
  checks: { tip: string; ok: boolean; note: string }[];
  issues: EssayIssue[];
  revised: string | null;
  created_at: string;
}

function EssayLog({ lv }: { lv: Lv }) {
  const [items, setItems] = useState<SavedEssay[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const [arm, setArm] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    fetch("/api/hsk30/essays", { cache: "no-store" })
      .then((r) => r.json().then((j) => ({ ok: r.ok, j })))
      .then(({ ok, j }) => {
        if (!alive) return;
        if (!ok) setErr((j as { error?: string }).error || "기록을 불러오지 못했어요.");
        else setItems(((j as { items?: SavedEssay[] }).items ?? []).filter((x) => String(x.level) === lv));
      })
      .catch(() => alive && setErr("기록을 불러오지 못했어요."));
    return () => {
      alive = false;
    };
  }, [lv]);
  const del = async (id: string) => {
    if (arm !== id) {
      setArm(id);
      return;
    }
    const r = await fetch(`/api/hsk30/essays?id=${id}`, { method: "DELETE" });
    if (r.ok) setItems((xs) => (xs ?? []).filter((x) => x.id !== id));
    setArm(null);
  };
  return (
    <div className="mt-5 border-t border-hairline pt-4">
      <h3 className="text-[14px] font-bold text-ink">내 작문·첨삭 기록 ({lv}급)</h3>
      {err && <p className="mt-2 text-[12.5px] text-seal">{err}</p>}
      {!err && !items && <p className="mt-2 text-[12.5px] text-muted">불러오는 중…</p>}
      {items && items.length === 0 && <p className="mt-2 text-[12.5px] text-muted">아직 저장한 작문이 없어요. 쓰고 나서 &lsquo;첨삭과 함께 저장&rsquo;을 눌러 보세요.</p>}
      <ul className="mt-2 space-y-2">
        {(items ?? []).map((x) => {
          const isOpen = open === x.id;
          return (
            <li key={x.id} className="rounded-lg border border-hairline bg-raise">
              <button type="button" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : x.id)} className="flex w-full flex-wrap items-center gap-2 px-3 py-2.5 text-left text-[12.5px]">
                <span className="font-semibold text-ink">{new Date(x.created_at).toLocaleDateString("ko-KR", { month: "numeric", day: "numeric" })}</span>
                <span className="text-bodytx">
                  {x.part}부분 · {x.kind}
                </span>
                <span className="ml-auto tabular-nums text-muted">
                  {x.char_count}/{x.target}자 · 규칙 {x.checks.filter((c) => c.ok).length}/{x.checks.length} · 고칠 곳 {x.issues.length}
                </span>
              </button>
              {isOpen && (
                <div className="space-y-2 px-3 pb-3 text-[13px]">
                  <p lang="zh" className="font-cn-sans text-[12.5px] text-muted">
                    {x.prompt}
                  </p>
                  <div className="rounded-lg bg-surface px-3 py-2" lang="zh">
                    <Marked text={x.body} issues={x.issues} />
                  </div>
                  {x.issues.length > 0 && (
                    <ol className="list-decimal space-y-1 pl-5 text-bodytx">
                      {x.issues.map((i, k) => (
                        <li key={k}>
                          <b className="text-ink">{i.title}</b> <span lang="zh" className="font-cn-sans">{i.text}</span>
                          {i.replace !== undefined && <span lang="zh" className="font-cn-sans text-jade-dark"> → {i.replace || "(삭제)"}</span>}
                        </li>
                      ))}
                    </ol>
                  )}
                  {x.revised && (
                    <div>
                      <p className="text-[12px] font-bold text-muted">첨삭 반영본</p>
                      <p lang="zh" className="whitespace-pre-wrap font-cn-sans text-[14px] leading-7 text-ink">
                        {x.revised}
                      </p>
                    </div>
                  )}
                  <ul className="space-y-0.5 text-[12px]">
                    {x.checks.map((c, k) => (
                      <li key={k}>
                        <span className={c.ok ? "text-jade" : "text-seal"}>{c.ok ? "✓" : "✗"}</span> {c.tip}
                      </li>
                    ))}
                  </ul>
                  <button type="button" onClick={() => del(x.id)} className="text-[12px] font-semibold text-muted underline">
                    {arm === x.id ? "한 번 더 누르면 지워요" : "이 기록 지우기"}
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
