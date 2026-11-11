"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, BookOpenText, Flame, Library } from "lucide-react";
import { useLocale } from "next-intl";
import { Link } from "@/i18n/routing";
import { txFor } from "@/lib/ui-i18n";
import { useHskData } from "@/lib/hsk-practice/data";
import { IDIOM_LABEL, IDIOM_THEME } from "@/lib/hsk-practice/constants";

// 홈 전면 '핵심 학습' — 사자성어 · 신조어 · 문법 노트를 큰 카드로 바로 보여 준다.
// 오늘 날짜로 고른 성어·신조어 한 개씩과 문법 노트 목록(이어 읽기)을 미리 보여 주고 각 화면으로 보낸다.

export const GRAMMAR_LAST_KEY = "en-grammar-last-v1";

function daySeed() {
  const d = new Date();
  return d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate();
}
const pick = <T,>(a: T[], salt: number) => (a.length ? a[(daySeed() * 7919 + salt) % a.length] : undefined);
const plain = (html?: string) => (html ?? "").replace(/<[^>]+>/g, "");

export default function StudyShowcase() {
  const tx = txFor(useLocale());
  const { data } = useHskData("idiom", "trend", "grammar");
  const [last, setLast] = useState<number | null>(null);
  useEffect(() => {
    try {
      const v = window.localStorage.getItem(GRAMMAR_LAST_KEY);
      if (v != null) setLast(Number(v));
    } catch {
      /* 저장소 없음 */
    }
  }, []);

  const idiom = useMemo(() => pick(data?.idiom ?? [], 11), [data]);
  const trend = useMemo(() => pick((data?.trend ?? []).filter((t) => t.k && t.h.length <= 8 && /[\u4e00-\u9fff]/.test(t.h)), 29), [data]);
  const articles = data?.grammar.articles ?? [];
  const th = idiom ? IDIOM_THEME[idiom.cat] : undefined;

  const cta = "mt-auto inline-flex items-center gap-1 pt-3 text-[13px] font-bold";
  const skeleton = <div className="h-14 animate-pulse rounded-xl2 bg-white/25" aria-hidden />;

  return (
    <section aria-labelledby="core-study-title" className="space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="core-study-title" className="text-[15px] font-extrabold text-ink">
          {tx("핵심 학습", "Core study", "核心学习")}
        </h2>
        <p className="text-[12px] text-muted">{tx("매일 하나씩 바뀌어요", "A new pick every day", "每天换一个")}</p>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        {/* 사자성어 */}
        <Link
          href="/idioms"
          className="card-pop flex min-h-[188px] flex-col rounded-xl3 p-4 text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-seal/60"
          style={{ background: `linear-gradient(150deg, ${th?.c1 ?? "#3f6fc0"}, ${th?.c2 ?? "#9db8ea"})` }}
        >
          <span className="flex items-center gap-1.5 text-[12px] font-bold opacity-90">
            <Library size={15} aria-hidden /> {tx("사자성어 · 오늘의 성어", "Idiom of the day", "今日成语")}
          </span>
          {idiom ? (
            <div className="mt-2">
              <p lang="zh" className="font-cn text-[26px] font-bold leading-tight tracking-wide">
                {idiom.h}
              </p>
              <p className="text-[12.5px] opacity-90">{idiom.p}</p>
              <p className="mt-1.5 line-clamp-2 text-[13px] font-semibold leading-snug">{idiom.note}</p>
              <p className="mt-0.5 text-[11.5px] opacity-80">#{IDIOM_LABEL[idiom.cat]}</p>
            </div>
          ) : (
            <div className="mt-2">{skeleton}</div>
          )}
          <span className={cta}>
            {tx("2030 실전 100선 보기", "See all 100", "查看 100 条")} <ArrowRight size={14} aria-hidden />
          </span>
        </Link>

        {/* 신조어 */}
        <div className="card-pop flex min-h-[188px] flex-col rounded-xl3 p-4 text-white" style={{ background: "linear-gradient(150deg, #c1442f, #f0a35e)" }}>
          <span className="flex items-center gap-1.5 text-[12px] font-bold opacity-90">
            <Flame size={15} aria-hidden /> {tx("신조어 · 요즘 중국어", "Buzzword of the day", "今日新词")}
          </span>
          {trend ? (
            <div className="mt-2">
              <p lang="zh" className="font-cn text-[26px] font-bold leading-tight">
                {trend.h}
              </p>
              <p className="text-[12.5px] opacity-90">{trend.p}</p>
              <p className="mt-1.5 line-clamp-2 text-[13px] font-semibold leading-snug">{plain(trend.k)}</p>
            </div>
          ) : (
            <div className="mt-2">{skeleton}</div>
          )}
          <div className="mt-auto flex flex-wrap gap-x-4 pt-3">
            <Link href="/trends" className="inline-flex items-center gap-1 text-[13px] font-bold underline-offset-2 hover:underline">
              {tx(`신조어 ${data ? data.trend.length : ""}개 보기`, "Browse buzzwords", "浏览新词")} <ArrowRight size={14} aria-hidden />
            </Link>
            {trend && (
              <Link href={`/hotword-practice?h=${encodeURIComponent(trend.h)}`} className="inline-flex items-center gap-1 text-[13px] font-bold opacity-90 underline-offset-2 hover:underline">
                {tx("이 단어로 작문", "Write with it", "用它写句子")}
              </Link>
            )}
          </div>
        </div>

        {/* 문법 노트 */}
        <div className="hsk-card flex min-h-[188px] flex-col p-4">
          <span className="flex items-center gap-1.5 text-[12px] font-bold text-jade-dark">
            <BookOpenText size={15} aria-hidden /> {tx("문법 노트 · 문장성분 8편", "Grammar notes · 8 lessons", "语法笔记 · 8 篇")}
          </span>
          {articles.length ? (
            <ol className="mt-2 space-y-1">
              {articles.slice(0, 8).map((a, i) => (
                <li key={a.title}>
                  <Link
                    href={`/grammar#g${i}`}
                    className={`flex items-center gap-2 rounded-lg px-1.5 py-0.5 text-[12.5px] hover:bg-ivory ${last === i ? "bg-jade-soft font-bold text-ink" : "text-bodytx"}`}
                  >
                    <span className="w-4 shrink-0 text-right tabular-nums text-muted">{i + 1}</span>
                    <span className="min-w-0 truncate">{a.title.split(" — ")[0]}</span>
                    {last === i && <span className="ml-auto shrink-0 text-[10.5px] text-jade-dark">{tx("읽던 곳", "Last read", "上次")}</span>}
                  </Link>
                </li>
              ))}
            </ol>
          ) : (
            <div className="mt-2 h-24 animate-pulse rounded-xl2 bg-ivory" aria-hidden />
          )}
          <Link href={last != null ? `/grammar#g${last}` : "/grammar"} className={`${cta} text-jade-dark`}>
            {last != null ? tx("이어 읽기", "Continue", "继续阅读") : tx("처음부터 읽기", "Start reading", "开始阅读")} <ArrowRight size={14} aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}
