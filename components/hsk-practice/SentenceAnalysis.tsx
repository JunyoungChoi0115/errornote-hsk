"use client";

// 작문 문장별 자세히 보기 — 검사 후 문장 목록, 누르면 그 문장의 낱말 급수·문형·짝 표현·첨삭·표현 바꾸기를 펼친다.
import { useEffect, useMemo, useState } from "react";
import type { EssayIssue } from "./essay-check";
import { analyzeSentence, buildLevelDict, splitSentences, type LevelDict, type SentenceReport } from "./sentence-analyze";

let dictP: Promise<LevelDict> | null = null;
export function loadDict(): Promise<LevelDict> {
  if (!dictP)
    dictP = fetch("/hsk-practice-data/hsk30lv.json?v=2026-12-11")
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
      })
      .then(buildLevelDict)
      .catch((e) => {
        dictP = null;
        throw e;
      });
  return dictP;
}

const LV_CLS = (lv: number | null, target: number) =>
  lv == null ? "text-bodytx" : lv > target ? "bg-seal-soft text-ink" : lv === target ? "bg-gold/30 text-ink" : lv >= target - 1 ? "bg-jade/15 text-ink" : "text-ink";
const LV_LABEL = (lv: number | null) => (lv == null ? "" : lv >= 7 ? "7–9" : String(lv));
const VERDICT = { ok: { t: "자연스러워요", c: "bg-jade/20" }, tip: { t: "다듬을 곳", c: "bg-gold/30" }, error: { t: "고칠 곳", c: "bg-seal-soft" } } as const;

export default function SentenceAnalysis({
  text,
  lv,
  issues,
  onApply,
}: {
  text: string;
  lv: "5" | "6";
  issues: EssayIssue[];
  /** 추천 표현으로 바로 바꾸기(글 전체 위치·원래 말·바꿀 말) */
  onApply?: (index: number, from: string, to: string) => void;
}) {
  const [dict, setDict] = useState<LevelDict | null>(null);
  const [err, setErr] = useState(false);
  // 처음엔 고칠 곳·다듬을 곳·추천이 있는 문장을 펼쳐 둔다
  const [open, setOpen] = useState<Set<number> | null>(null);
  useEffect(() => {
    let live = true;
    loadDict().then(
      (d) => live && setDict(d),
      () => live && setErr(true),
    );
    return () => {
      live = false;
    };
  }, []);
  const target = Number(lv);
  const reports = useMemo(
    () => (dict ? splitSentences(text).map(({ s, at }) => analyzeSentence(s, at, target, dict, issues)) : []),
    [dict, text, target, issues],
  );
  const opened = open ?? new Set(reports.map((r, i) => (r.verdict !== "ok" || r.upgrades.length ? i : -1)).filter((i) => i >= 0));
  const toggle = (i: number) => {
    const n = new Set(opened);
    if (n.has(i)) n.delete(i);
    else n.add(i);
    setOpen(n);
  };
  const sum = reports.reduce(
    (a, r) => ({
      fix: a.fix + r.issues.length + r.checks.length,
      up: a.up + r.upgrades.length,
      tw: a.tw + r.targetWords.length,
      ok: a.ok + (r.verdict === "ok" ? 1 : 0),
    }),
    { fix: 0, up: 0, tw: 0, ok: 0 },
  );

  return (
    <section aria-labelledby="sa-h" className="mt-4 rounded-xl2 border border-line2 bg-raise p-3.5">
      <h3 id="sa-h" className="text-[14px] font-bold text-ink">
        문장별 자세히 보기
      </h3>
      <p className="mt-0.5 text-[12px] leading-relaxed text-muted">
        문장을 누르면 낱말 급수·쓰인 문형·짝 표현·고칠 곳·표현 바꾸기를 보여 줘요. 규칙으로 찾는 &lsquo;의심&rsquo;이라, 규칙에 없는 어색함은 못 잡아요.
      </p>
      {reports.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5 text-[12px] font-semibold">
          <span className="rounded-full bg-surface-2 px-2.5 py-1 text-ink">
            문장 {reports.length}개 중 자연스러움 {sum.ok}
          </span>
          <span className="rounded-full bg-surface-2 px-2.5 py-1 text-ink">고칠·다듬을 곳 {sum.fix}</span>
          <span className="rounded-full bg-gold/30 px-2.5 py-1 text-ink">{target}급 낱말 {sum.tw}개 사용</span>
          <span className="rounded-full bg-jade/20 px-2.5 py-1 text-ink">급수 맞춤 추천 {sum.up}</span>
        </div>
      )}
      {err && <p className="mt-2 text-[12.5px] text-seal">단어 급수표를 불러오지 못했어요. 잠시 뒤 다시 검사해 주세요.</p>}
      {!dict && !err && <p className="mt-2 text-[12.5px] text-muted">단어 급수표를 불러오는 중…</p>}
      <ol className="mt-2 space-y-1.5">
        {reports.map((r, i) => (
          <li key={`${r.at}-${i}`}>
            <button
              type="button"
              aria-expanded={opened.has(i)}
              onClick={() => toggle(i)}
              className={`flex w-full items-start gap-2 rounded-lg border px-2.5 py-2 text-left ${opened.has(i) ? "border-seal bg-surface" : "border-hairline bg-surface hover:border-line2"}`}
            >
              <span className="mt-0.5 w-5 flex-none text-[12px] font-bold text-muted tabular-nums">{i + 1}</span>
              <span lang="zh" className="min-w-0 flex-1 font-cn-sans text-[14px] leading-relaxed text-ink">
                {r.text.trim()}
              </span>
              <span className={`flex-none rounded-full px-2 py-0.5 text-[11px] font-bold text-ink ${VERDICT[r.verdict].c}`}>
                {VERDICT[r.verdict].t}
                {r.verdict !== "ok" && ` ${r.issues.length + r.checks.length}`}
                {r.upgrades.length > 0 && ` · 추천 ${r.upgrades.length}`}
              </span>
            </button>
            {opened.has(i) && <Detail r={r} target={target} onApply={onApply} />}
          </li>
        ))}
      </ol>
    </section>
  );
}

function Detail({ r, target, onApply }: { r: SentenceReport; target: number; onApply?: (index: number, from: string, to: string) => void }) {
  const words = r.tokens.filter((t) => t.lv != null).length || 1;
  const pct = (n: number) => Math.round((n / words) * 100);
  return (
    <div className="mt-1.5 space-y-3 rounded-lg border border-hairline bg-surface p-3 text-[13px]">
      {/* 낱말 급수 */}
      <div>
        <p className="text-[12px] font-bold text-muted">낱말과 HSK 3.0 급수</p>
        <p lang="zh" className="mt-1 flex flex-wrap gap-1 font-cn-sans">
          {r.tokens.map((t, k) => (
            <span key={k} className={`rounded px-1 py-0.5 ${LV_CLS(t.lv, target)}`} title={t.lv ? `${LV_LABEL(t.lv)}급` : "단어표에 없음"}>
              {t.w}
              {t.lv != null && t.w.length > 1 && <sub className="ml-0.5 text-[9.5px] text-muted">{LV_LABEL(t.lv)}</sub>}
            </span>
          ))}
        </p>
        <p className="mt-1.5 text-[12px] text-bodytx">
          1~4급 {pct(r.dist.low)}% · 5급 {pct(r.dist.five)}% · 6급 {pct(r.dist.six)}%{r.dist.high ? ` · 7급 이상 ${pct(r.dist.high)}%` : ""} · 한자 {r.chars}자
        </p>
        <p className="mt-0.5 text-[12px] text-bodytx">
          {r.targetWords.length ? (
            <>
              <b className="text-ink">{target}급 낱말</b> {r.targetWords.join("·")} — 급수에 맞는 어휘를 잘 썼어요.
            </>
          ) : (
            <>{target}급 낱말이 없어요. 아래 &lsquo;표현 바꾸기&rsquo;처럼 한 단계 높은 말을 섞어 보세요.</>
          )}
        </p>
        {r.overWords.length > 0 && (
          <p className="mt-0.5 text-[12px] text-bodytx">
            <b className="text-ink">급수보다 높은 말</b> {r.overWords.map((o) => `${o.w}(${LV_LABEL(o.lv)}급)`).join("·")} — 써도 되지만 뜻과 쓰임이 정확한지 한 번 더 확인해요.
          </p>
        )}
      </div>

      {/* 문형 */}
      {r.patterns.length > 0 && (
        <div>
          <p className="text-[12px] font-bold text-muted">쓰인 문형</p>
          <ul className="mt-1 flex flex-wrap gap-1.5">
            {r.patterns.map((p) => (
              <li key={p.name} className="rounded-full bg-surface-2 px-2.5 py-1 text-[12px] text-ink" title={p.ko}>
                {p.name} <span className="text-muted">· {p.ko}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* 고칠 곳 */}
      <div>
        <p className="text-[12px] font-bold text-muted">고칠 곳·다듬을 곳</p>
        {r.issues.length + r.checks.length === 0 ? (
          <p className="mt-1 text-[12.5px] text-bodytx">규칙으로 찾을 수 있는 문제는 없어요.</p>
        ) : (
          <ul className="mt-1 space-y-1.5">
            {r.issues.map((i) => (
              <li key={i.id + i.index} className="rounded-lg bg-surface-2 px-2.5 py-1.5">
                <b className={i.level === "error" ? "text-seal" : "text-ink"}>
                  {i.level === "error" ? "오류" : "어색함"} · {i.title}
                </b>{" "}
                <span lang="zh" className="font-cn-sans">「{i.text}」</span>
                <span className="block text-[12px] text-bodytx">{i.why}</span>
                <span className="block text-[12px] text-ink">→ {i.fix}</span>
              </li>
            ))}
            {r.checks.map((c) => (
              <li key={c.title} className="rounded-lg bg-surface-2 px-2.5 py-1.5">
                <b className={c.level === "error" ? "text-seal" : "text-ink"}>
                  {c.level === "error" ? "오류" : "다듬기"} · {c.title}
                </b>
                <span className="block text-[12px] text-bodytx">{c.why}</span>
                <span lang="zh" className="block font-cn-sans text-[12.5px] text-ink">
                  → {c.fix}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* 표현 바꾸기 */}
      {r.upgrades.length > 0 && (
        <div>
          <p className="text-[12px] font-bold text-muted">급수에 맞춘 표현 추천 (선택 · {target}급 안에서 한 단계 높은 말)</p>
          <ul className="mt-1 space-y-1.5">
            {r.upgrades.map((u) => (
              <li key={u.from} className="text-[12.5px] text-bodytx">
                <span lang="zh" className="font-cn-sans text-ink">{u.from}</span> →{" "}
                {u.to.map((w) =>
                  onApply ? (
                    <button
                      key={w}
                      type="button"
                      onClick={() => onApply(u.index, u.from, w)}
                      className="mr-1 rounded-full border border-jade/50 bg-jade/10 px-2 py-0.5 font-cn-sans text-[13px] font-semibold text-ink hover:bg-jade/25"
                      lang="zh"
                    >
                      {w}로 바꾸기
                    </button>
                  ) : (
                    <span key={w} lang="zh" className="mr-1 font-cn-sans text-ink">
                      {w}
                    </span>
                  ),
                )}
                <span className="block text-[12px] text-muted">{u.note} 문맥에 맞을 때만 바꾸세요.</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
