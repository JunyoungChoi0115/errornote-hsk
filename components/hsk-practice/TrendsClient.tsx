"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useHskData } from "@/lib/hsk-practice/data";
import { useHskProgress } from "@/lib/hsk-practice/use-progress";
import {
  DRAMA_THEME,
  TCAT_LABEL,
  TCATS,
  TTHEME,
  XHS_HOOKS,
  catOf,
  xhsContext,
  xhsHashtags,
} from "@/lib/hsk-practice/constants";
import { highlightTerm, shuffle } from "@/lib/hsk-practice/quiz";
import type { TrendItem } from "@/lib/hsk-practice/types";
import { LoadState, PageHead, Rich, SpeakButton } from "./ui";
import TrendArt from "@/components/learn/art/TrendArt";

// 신조어 — 요즘 중국어 인터넷 유행어·구어. 주제를 고르면 샤오홍슈 스타일 카드뉴스를 세로로 넘긴다.

function Dialogue({ t }: { t: TrendItem }) {
  const lines = t.d?.length ? t.d : t.ex ? [{ a: "A", ...t.ex }] : [];
  if (!lines.length) return null;
  return (
    <div className="mt-3">
      <p className="mb-1.5 text-[11px] font-bold text-muted">{t.d?.length ? "이런 상황에서" : "예문"}</p>
      <div className="space-y-2">
        {lines.map((l, i) => (
          <div key={i} className={`flex items-start gap-2 ${l.a === "B" ? "flex-row-reverse text-right" : ""}`}>
            <div className={`min-w-0 max-w-[85%] rounded-2xl px-3 py-2 ${l.a === "B" ? "bg-seal-soft" : "bg-surface-2"}`}>
              <Rich html={highlightTerm(l.z, t.h)} className="font-cn-sans text-[14.5px] text-ink" />
              <p className="font-serif text-[12px] italic text-bodytx">{l.p}</p>
              <p className="text-[12px] text-bodytx">{l.k}</p>
            </div>
            <SpeakButton text={l.z} label="" small />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function TrendsClient() {
  const { data, error } = useHskData("trend");
  const { update } = useHskProgress();
  const [cat, setCat] = useState<string | null>(null);
  const feed = useRef<HTMLDivElement>(null);

  const list = useMemo(() => {
    if (!data || !cat) return [];
    return shuffle((cat === "all" ? data.trend : data.trend.filter((t) => catOf(t) === cat)).slice());
  }, [data, cat]);

  // 화면에 본 표현을 기록(진도의 trendSeen)
  useEffect(() => {
    const box = feed.current;
    if (!box || !list.length) return;
    const seen = new Set<string>();
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          const h = (e.target as HTMLElement).dataset.h;
          if (e.isIntersecting && h && !seen.has(h)) {
            seen.add(h);
            update((p) => {
              p.trendSeen[h] = 1;
            });
          }
        }),
      { threshold: 0.55 },
    );
    box.querySelectorAll("[data-h]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [list, update]);

  if (!data) return <LoadState error={error} />;

  if (!cat) {
    const subs = TCATS.filter((c) => c[0] !== "all");
    return (
      <div>
        <PageHead eyebrow="新词 · 신조어" title="요즘 중국어 표현" sub="분류를 하나 골라 그 주제의 유행어·구어 표현을 카드로 넘겨 보세요." />
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setCat("all")}
            className="card-pop col-span-2 flex items-center gap-3 rounded-xl3 bg-ink p-4 text-left text-paper"
          >
            <span className="text-3xl" aria-hidden>
              🌐
            </span>
            <span>
              <b className="block">전체 보기</b>
              <span className="text-[12px] opacity-80">{data.trend.length}개 표현 전부</span>
            </span>
          </button>
          {subs.map(([c, l]) => {
            const th = TTHEME[c] || { e: "🏷️", c1: "#8a8f98", c2: "#c4c8ce" };
            return (
              <button
                key={c}
                type="button"
                onClick={() => setCat(c)}
                className="card-pop flex min-h-[110px] flex-col items-start justify-end rounded-xl3 p-4 text-left text-white"
                style={{ background: `linear-gradient(150deg, ${th.c1}, ${th.c2})` }}
              >
                <span className="text-2xl" aria-hidden>
                  {th.e}
                </span>
                <span className="mt-1 text-[15px] font-bold">{l}</span>
                <span className="text-[12px] opacity-85">{data.trend.filter((t) => catOf(t) === c).length}개 표현</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setCat(null)}
          className="rounded-lg border border-line2 bg-raise px-2.5 py-1 text-[12px] font-semibold text-bodytx hover:text-ink"
        >
          ← 주제
        </button>
        <b className="text-ink">{cat === "all" ? "전체" : TCAT_LABEL[cat]}</b>
        <span className="ml-auto text-[12px] text-muted">{list.length}개</span>
      </div>
      <div ref={feed} className="space-y-4">
        {list.map((t, i) => {
          const c = catOf(t);
          const th = TTHEME[c] || { e: "✨", c1: "#8a8f98", c2: "#c4c8ce" };
          const bt = c === "drama" && t.badge ? DRAMA_THEME[t.badge] : undefined;
          const label = TCAT_LABEL[c] || "밈·유행어";
          return (
            <article key={t.h} data-h={t.h} className="hsk-card overflow-hidden">
              <TrendArt h={t.h} c1={bt?.c1 || th.c1} c2={bt?.c2 || th.c2} e={th.e} className="block aspect-[5/3] w-full" />
              <div
                className="relative flex min-h-[120px] flex-col justify-end p-5 pt-9 text-white"
                style={{ background: `linear-gradient(150deg, ${bt?.c1 || th.c1}, ${bt?.c2 || th.c2})` }}
              >
                <span className="w-fit rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-semibold">{label}</span>
                <span lang="zh" className={`mt-2 font-cn-sans font-bold leading-tight ${t.h.length > 6 ? "text-[26px]" : "text-[36px]"}`}>
                  {t.h}
                </span>
                <span className="font-serif text-[14px] italic opacity-90">{t.p}</span>
                <span className="absolute left-4 top-3 font-mono text-[11px] opacity-80">
                  {i + 1} / {list.length}
                </span>
              </div>
              <div className="p-5">
                <p className="text-[13.5px] font-semibold text-seal">{XHS_HOOKS[i % XHS_HOOKS.length]}</p>
                <p className="mt-2 flex flex-wrap items-center gap-2 text-[14px] text-ink">
                  <b lang="zh" className="font-cn-sans">
                    {t.h}
                  </b>
                  = {t.k}
                  <SpeakButton text={t.h} small />
                </p>
                {t.note && <Rich html={t.note} className="mt-2 text-[13.5px] leading-[1.8] text-bodytx" />}
                <p className="mt-2 text-[12.5px] text-muted">{xhsContext(c, i)}</p>
                {t.badge && (
                  <p className="mt-2 text-[13px] text-bodytx">
                    <b className="text-seal">{t.badge}</b>
                    {t.year ? ` · ${t.year}년작` : ""}
                    {t.genre ? ` · ${t.genre}` : ""} 관련 표현이에요.
                  </p>
                )}
                <Dialogue t={t} />
                <p className="mt-3 flex flex-wrap gap-1.5">
                  {xhsHashtags(t, label).map((tag) => (
                    <span key={tag} className="text-[12px] font-semibold text-focus">
                      {tag}
                    </span>
                  ))}
                </p>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
