"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "@/i18n/routing";
import { useHskData } from "@/lib/hsk-practice/data";
import { useHskProgress } from "@/lib/hsk-practice/use-progress";
import { isLearned, learnedCount, matureCount, streakCount, todayStr } from "@/lib/hsk-practice/progress";
import { LoadState, PageHead, Stat } from "./ui";

// 학습 기록 — HSK 대비 사이트의 "진도" 탭: 오늘 기록, 월별 학습 그래프, 급수별 진행률.

const WD = ["일", "월", "화", "수", "목", "금", "토"];

export default function HistoryClient() {
  const { data, error } = useHskData("vocab");
  const { progress } = useHskProgress();
  const now = new Date();
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [sel, setSel] = useState<string | null>(null);

  const month = useMemo(() => {
    if (!progress) return null;
    const days = new Date(ym.y, ym.m + 1, 0).getDate();
    const rows = Array.from({ length: days }, (_, i) => {
      const k = todayStr(new Date(ym.y, ym.m, i + 1));
      const r = progress.daily[k] || { n: 0, r: 0 };
      return { k, d: i + 1, n: r.n || 0, r: r.r || 0, q: r.q || 0, qc: r.qc || 0 };
    });
    const max = Math.max(1, ...rows.map((x) => x.n + x.r + x.q));
    return { rows, max, total: rows.reduce((a, x) => a + x.n + x.r, 0), quiz: rows.reduce((a, x) => a + x.q, 0) };
  }, [progress, ym]);

  if (!data || !progress || !month) return <LoadState error={error} />;
  const d = progress.daily[todayStr()] || { n: 0, r: 0 };
  const shift = (delta: number) => {
    const dt = new Date(ym.y, ym.m + delta, 1);
    setYm({ y: dt.getFullYear(), m: dt.getMonth() });
    setSel(null);
  };
  const isFuture = ym.y > now.getFullYear() || (ym.y === now.getFullYear() && ym.m >= now.getMonth());
  const selRow = sel ? month.rows.find((r) => r.k === sel) : null;

  return (
    <div className="space-y-4">
      <PageHead eyebrow="进度 · 학습 기록" title="HSK 단어 학습 기록" />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat n={d.n} label="오늘 새 단어" tone="jade" />
        <Stat n={d.r} label="오늘 복습" tone="seal" />
        <Stat n={streakCount(progress)} label="연속 학습일" tone="gold" />
        <Stat n={learnedCount(progress)} label="학습한 단어" />
      </div>

      <section className="rounded-xl3 border border-hairline bg-surface p-4">
        <div className="flex items-center gap-2">
          <h2 className="text-base text-ink">
            {ym.y}년 {ym.m + 1}월
          </h2>
          <span className="text-[12px] text-muted">
            학습 {month.total} · 문제 {month.quiz}
          </span>
          <span className="ml-auto flex gap-1">
            <button type="button" aria-label="이전 달" onClick={() => shift(-1)} className="rounded-lg border border-line2 p-1 text-bodytx hover:text-ink">
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              aria-label="다음 달"
              disabled={isFuture}
              onClick={() => shift(1)}
              className="rounded-lg border border-line2 p-1 text-bodytx hover:text-ink disabled:opacity-40"
            >
              <ChevronRight size={16} />
            </button>
          </span>
        </div>
        <div className="mt-3 flex h-28 items-end gap-[2px]" role="img" aria-label="일별 학습량 막대그래프">
          {month.rows.map((r) => {
            const h = ((r.n + r.r + r.q) / month.max) * 100;
            return (
              <button
                key={r.k}
                type="button"
                onClick={() => setSel(r.k)}
                title={`${r.d}일`}
                className={`flex h-full min-w-0 flex-1 flex-col justify-end rounded-t-sm ${sel === r.k ? "bg-surface-2" : ""}`}
              >
                <span className="block w-full rounded-t-sm bg-gold" style={{ height: `${(r.q / month.max) * 100}%` }} />
                <span className="block w-full bg-jade" style={{ height: `${(r.r / month.max) * 100}%` }} />
                <span className="block w-full rounded-t-sm bg-seal" style={{ height: `${(r.n / month.max) * 100}%`, minHeight: h ? 0 : 0 }} />
              </button>
            );
          })}
        </div>
        <div className="mt-1 flex justify-between font-mono text-[10.5px] text-muted">
          <span>1</span>
          <span>{Math.ceil(month.rows.length / 2)}</span>
          <span>{month.rows.length}</span>
        </div>
        <p className="mt-2 flex flex-wrap gap-3 text-[11.5px] text-bodytx">
          <span><i className="mr-1 inline-block h-2 w-2 rounded-sm bg-seal" />새 단어</span>
          <span><i className="mr-1 inline-block h-2 w-2 rounded-sm bg-jade" />복습</span>
          <span><i className="mr-1 inline-block h-2 w-2 rounded-sm bg-gold" />문제</span>
        </p>
        {selRow && (
          <p className="mt-2 rounded-lg bg-surface-2 px-3 py-2 text-[12.5px] text-ink">
            {ym.m + 1}월 {selRow.d}일({WD[new Date(ym.y, ym.m, selRow.d).getDay()]}) · 새 단어 {selRow.n} · 복습 {selRow.r} · 문제{" "}
            {selRow.q}
            {selRow.q ? ` (정답 ${selRow.qc})` : ""}
          </p>
        )}
      </section>

      <section className="rounded-xl3 border border-hairline bg-surface p-4">
        <h2 className="text-base text-ink">급수별 진행</h2>
        <ul className="mt-3 space-y-2">
          {[5, 6].map((lv) => {
            const list = data.vocab.filter((v) => v.lv === lv);
            const done = list.filter((v) => isLearned(progress.cards[v.h])).length;
            const pct = list.length ? Math.round((done / list.length) * 100) : 0;
            return (
              <li key={lv} className="flex items-center gap-2 text-[13px]">
                <span className="w-[4.5em] text-bodytx">HSK {lv}급</span>
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
                  <i className="block h-full rounded-full bg-seal" style={{ width: `${pct}%` }} />
                </span>
                <span className="font-mono text-[12px] text-muted">
                  {done}/{list.length}
                </span>
              </li>
            );
          })}
        </ul>
        <p className="mt-3 text-[12px] text-muted">장기 기억(복습 간격 21일 이상) {matureCount(progress)}개</p>
      </section>

      <p className="text-center text-[12.5px] text-muted">
        <Link href="/hsk-practice" className="underline underline-offset-2 hover:text-ink">
          유형별 정답률은 문제 화면에서
        </Link>
        {" · "}
        <Link href="/friends" className="underline underline-offset-2 hover:text-ink">
          친구와 비교
        </Link>
      </p>
    </div>
  );
}
