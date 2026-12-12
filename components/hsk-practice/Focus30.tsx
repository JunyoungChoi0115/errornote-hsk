"use client";

// 시험 전 꼭 볼 단어 — 묶음(바꿔 말하기 짝·빈칸 혼동어·서면어·주제 어휘·손글씨 혼동 한자·어순 문형)별로
// 주의 포인트·헷갈리는 짝·예문을 보고 '외웠어요' 표시, 묶음 단위로 문제로 확인(보기 3개).
import { useMemo, useState } from "react";
import { choicesFor, type Choice } from "@/lib/hsk-practice/card30";
import type { Focus30Item, Focus30Set } from "@/lib/hsk-practice/data";
import { todayStr } from "@/lib/hsk-practice/progress";
import type { HskProgress } from "@/lib/hsk-practice/types";
import { SpeakButton } from "./ui";

type Update = (fn: (p: HskProgress) => void) => void;
const key = (s: Focus30Set, it: Focus30Item) => `${s.id}:${it.w}`;
const AREA_CLS: Record<string, string> = {
  "듣기·독해": "bg-[var(--jade-soft)]",
  독해: "bg-[var(--jade-soft)]",
  쓰기: "bg-[var(--seal-soft)]",
};

/** 틀린 글자 오답이 있으면 '맞는 한자 고르기', 아니면 뜻 고르기 */
function choicesOf(it: Focus30Item, pool: [string, string][]): Choice[] {
  if (it.bad?.length) {
    return [it.w, ...it.bad.slice(0, 2)].sort(() => Math.random() - 0.5).map((w) => ({ key: w, text: w }));
  }
  return choicesFor("meaning", it.w, it.ko, pool);
}

interface Quiz {
  order: Focus30Item[];
  idx: number;
  choices: Choice[];
  picked: string | null;
  wrong: Focus30Item[];
}

export default function Focus30({ sets, progress, update }: { sets: Focus30Set[]; progress: HskProgress; update: Update }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [onlyLeft, setOnlyLeft] = useState(false);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const done = progress.focus30 ?? {};
  const set = sets.find((s) => s.id === openId) ?? null;
  const pool = useMemo(() => (set ? set.items.map((it) => [it.w, it.ko] as [string, string]) : []), [set]);

  const toggle = (s: Focus30Set, it: Focus30Item) =>
    update((p) => {
      const m = (p.focus30 ??= {});
      const k = key(s, it);
      if (m[k]) delete m[k];
      else m[k] = todayStr();
    });

  const startQuiz = (s: Focus30Set) => {
    const order = [...s.items].sort(() => Math.random() - 0.5);
    const pl: [string, string][] = pool.length ? pool : s.items.map((i) => [i.w, i.ko]);
    setQuiz({ order, idx: 0, choices: choicesOf(order[0], pl), picked: null, wrong: [] });
  };

  // ── 묶음 목록 ──
  if (!set) {
    return (
      <section aria-labelledby="f30-h" className="rounded-xl3 border border-hairline bg-surface p-4">
        <h2 id="f30-h" className="flex items-center gap-2 text-[15px] font-extrabold text-ink">
          <span aria-hidden>📌</span> 시험 전 꼭 볼 단어
        </h2>
        <p className="mt-1 text-[12.5px] leading-relaxed text-bodytx">
          기출에서 점수가 갈리는 단어를 묶어 두었어요. 시험 직전에 묶음 하나씩 훑고, &lsquo;문제로 확인&rsquo;으로 점검해요.
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {sets.map((s) => {
            const n = s.items.filter((it) => done[key(s, it)]).length;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setOpenId(s.id);
                  setOnlyLeft(false);
                }}
                className="card-pop rounded-xl2 border border-hairline bg-surface p-3 text-left hover:border-seal"
              >
                <span className={`inline-block rounded-md px-1.5 py-0.5 text-[11px] font-bold text-ink ${AREA_CLS[s.area] ?? "bg-surface-2"}`}>{s.area}</span>
                <span className="mt-1 block text-[14px] font-semibold text-ink">{s.title}</span>
                <span className="block text-[12px] leading-snug text-bodytx">{s.desc}</span>
                <span className="mt-1.5 flex items-center gap-2 text-[11.5px] text-muted">
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
                    <span className="block h-full rounded-full" style={{ width: `${(n / s.items.length) * 100}%`, background: "var(--jade)" }} />
                  </span>
                  외움 {n}/{s.items.length}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    );
  }

  // ── 문제로 확인 ──
  if (quiz) {
    const cur = quiz.order[quiz.idx];
    if (!cur) {
      return (
        <section className="space-y-3 rounded-xl3 border border-hairline bg-surface p-4">
          <p className="text-[15px] font-bold text-ink">
            {set.title} · {quiz.order.length}개 중 {quiz.order.length - quiz.wrong.length}개 맞혔어요
          </p>
          {quiz.wrong.length > 0 && (
            <ul className="space-y-1.5">
              {quiz.wrong.map((it) => (
                <li key={it.w} className="rounded-lg bg-surface-2 px-3 py-2 text-[13px]">
                  <span lang="zh" className="font-cn-sans text-[16px] text-ink">
                    {it.w}
                  </span>{" "}
                  <span className="hsk-pinyin">{it.py}</span> {it.ko}
                  <span className="block text-[12px] text-bodytx">{it.note}</span>
                </li>
              ))}
            </ul>
          )}
          <div className="flex gap-2">
            <button type="button" onClick={() => startQuiz(set)} className="hsk-btn px-4 py-2">
              다시 풀기
            </button>
            <button type="button" onClick={() => setQuiz(null)} className="rounded-xl2 border border-line2 bg-raise px-4 py-2 text-[13px] font-semibold text-bodytx hover:text-ink">
              목록으로
            </button>
          </div>
        </section>
      );
    }
    const answered = !!quiz.picked;
    const ok = quiz.picked === cur.w;
    return (
      <section className="space-y-3">
        <div className="flex items-center justify-between text-[12.5px] text-muted">
          <button type="button" onClick={() => setQuiz(null)} className="rounded-lg border border-line2 bg-raise px-2.5 py-1 font-semibold text-bodytx hover:text-ink">
            ← 그만하기
          </button>
          <span className="font-mono">
            {quiz.idx + 1} / {quiz.order.length}
          </span>
        </div>
        <div className="hsk-card px-5 pb-6 pt-8 text-center">
          <p className="text-[11.5px] font-semibold text-muted">
            {set.title} · {cur.bad?.length ? "바르게 쓴 한자는?" : "알맞은 뜻은?"}
          </p>
          {cur.bad?.length && !answered ? (
            <>
              <div className="mt-2 text-[26px] font-bold text-ink">{cur.ko}</div>
              <div className="font-serif text-lg italic text-seal">{cur.py}</div>
            </>
          ) : (
            <>
              <div lang="zh" className="mt-2 font-cn-sans text-[44px] font-medium leading-tight text-ink">
                {cur.w}
              </div>
              {answered && <div className="font-serif text-lg italic text-seal">{cur.py}</div>}
            </>
          )}
          <div className="mx-auto mt-4 grid max-w-[480px] gap-2">
            {quiz.choices.map((c) => {
              const right = c.key === cur.w;
              const mine = quiz.picked === c.key;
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
                  onClick={() => {
                    const wrong = c.key === cur.w ? quiz.wrong : [...quiz.wrong, cur];
                    setQuiz({ ...quiz, picked: c.key, wrong });
                  }}
                  lang={cur.bad?.length ? "zh" : undefined}
                  className={`flex items-center justify-between gap-2 rounded-xl2 border px-4 py-3 text-left text-ink ${cur.bad?.length ? "font-cn-sans text-[24px]" : "text-[15px]"} ${look}`}
                >
                  <span>{c.text}</span>
                  {answered && !right && !cur.bad?.length && (
                    <span lang="zh" className="font-cn-sans text-[12px] text-muted">
                      {c.key}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {answered && (
            <div className="mx-auto mt-4 max-w-[520px] text-left">
              <p
                role="status"
                className="rounded-xl2 px-3 py-2 text-[13.5px] font-bold"
                style={{ background: ok ? "var(--jade-soft)" : "var(--seal-soft)", color: ok ? "var(--jade)" : "var(--seal)" }}
              >
                {ok ? "맞았어요!" : "아쉬워요 — 끝나고 다시 볼 단어에 넣었어요"}
              </p>
              <p className="mt-2 text-[13px] text-ink">
                <b>주의</b> {cur.note}
              </p>
              {cur.z && (
                <p lang="zh" className="mt-1.5 font-cn-sans text-[15px] text-ink">
                  {cur.z} <span className="block font-sans text-[12.5px] text-bodytx">{cur.k}</span>
                </p>
              )}
            </div>
          )}
        </div>
        {answered && (
          <button
            type="button"
            onClick={() => {
              const idx = quiz.idx + 1;
              const nx = quiz.order[idx];
              setQuiz({ ...quiz, idx, picked: null, choices: nx ? choicesOf(nx, pool) : [] });
            }}
            className="hsk-btn w-full py-3 text-[15px]"
          >
            {quiz.idx + 1 < quiz.order.length ? "다음" : "결과 보기"}
          </button>
        )}
      </section>
    );
  }

  // ── 묶음 안 ──
  const items = onlyLeft ? set.items.filter((it) => !done[key(set, it)]) : set.items;
  const n = set.items.filter((it) => done[key(set, it)]).length;
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button type="button" onClick={() => setOpenId(null)} className="rounded-lg border border-line2 bg-raise px-2.5 py-1 text-[12px] font-semibold text-bodytx hover:text-ink">
          ← 묶음 목록
        </button>
        <span className="text-[12.5px] font-semibold text-muted">
          외움 {n}/{set.items.length}
        </span>
      </div>
      <div className="rounded-xl3 border border-hairline bg-surface p-4">
        <span className={`inline-block rounded-md px-1.5 py-0.5 text-[11px] font-bold text-ink ${AREA_CLS[set.area] ?? "bg-surface-2"}`}>{set.area}</span>
        <h2 className="mt-1 text-[16px] font-extrabold text-ink">{set.title}</h2>
        <p className="mt-0.5 text-[12.5px] leading-relaxed text-bodytx">{set.desc}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => startQuiz(set)} className="hsk-btn px-4 py-2">
            문제로 확인 ({set.items.length})
          </button>
          <label className="flex items-center gap-1.5 text-[12.5px] text-bodytx">
            <input type="checkbox" checked={onlyLeft} onChange={(e) => setOnlyLeft(e.target.checked)} />안 외운 것만
          </label>
        </div>
      </div>
      <ul className="space-y-2">
        {items.map((it) => {
          const k = key(set, it);
          const on = !!done[k];
          return (
            <li key={k} className={`rounded-xl2 border bg-surface p-3.5 ${on ? "border-hairline opacity-70" : "border-line2"}`}>
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-baseline gap-x-2">
                    <span lang="zh" className="font-cn-sans text-[22px] font-medium text-ink">
                      {it.w}
                    </span>
                    <span className="hsk-pinyin text-[13px]">{it.py}</span>
                    {it.lv > 0 && <span className="text-[11px] font-semibold text-muted">새 {it.lv >= 7 ? "7–9" : it.lv}급</span>}
                  </p>
                  <p className="text-[14px] font-semibold text-ink">{it.ko}</p>
                  <p className="mt-1 rounded-lg bg-[var(--gold-soft,var(--surface-2))] px-2.5 py-1.5 text-[12.5px] leading-relaxed text-ink">
                    <b>주의</b> {it.note}
                  </p>
                  {it.vs && (
                    <p className="mt-1 text-[12px] text-bodytx">
                      헷갈리는 짝 <span lang="zh" className="font-cn-sans text-[14px] text-ink">{it.vs}</span>
                    </p>
                  )}
                  {it.z && (
                    <p lang="zh" className="mt-1.5 font-cn-sans text-[15px] text-ink">
                      {it.z}
                      <span className="block font-sans text-[12.5px] text-bodytx">{it.k}</span>
                    </p>
                  )}
                </div>
                <div className="flex flex-none flex-col items-end gap-1.5">
                  <SpeakButton text={it.z || it.w} label="듣기" small />
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(set, it)}
                    className={`rounded-full border px-2.5 py-1 text-[12px] font-bold ${on ? "border-[var(--jade)] bg-[var(--jade-soft)] text-ink" : "border-line2 bg-raise text-bodytx hover:text-ink"}`}
                  >
                    {on ? "✓ 외웠어요" : "외웠어요"}
                  </button>
                </div>
              </div>
            </li>
          );
        })}
        {items.length === 0 && <li className="rounded-xl2 bg-surface-2 px-4 py-6 text-center text-[13px] text-bodytx">이 묶음은 다 외웠어요! 문제로 한 번 더 확인해 보세요.</li>}
      </ul>
    </section>
  );
}
