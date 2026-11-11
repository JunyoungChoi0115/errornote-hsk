"use client";

import { useEffect, useRef, useState } from "react";
import { useHskData } from "@/lib/hsk-practice/data";
import { IDIOM_CATS, IDIOM_LABEL, IDIOM_THEME } from "@/lib/hsk-practice/constants";
import { highlightTerm } from "@/lib/hsk-practice/quiz";
import { LoadState, PageHead, Rich, SpeakButton } from "./ui";
import IdiomArt from "@/components/learn/art/IdiomArt";

// 사자성어 — 2030 실전 100선. 주제를 고르면 가로로 넘기는 카드뉴스.

export default function IdiomsClient() {
  const { data, error } = useHskData("idiom");
  const [cat, setCat] = useState<string | null>(null);
  const [idx, setIdx] = useState(0);
  const deck = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = deck.current;
    if (!box) return;
    box.scrollLeft = 0;
    setIdx(0);
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && setIdx(Number((e.target as HTMLElement).dataset.i))),
      { root: box, threshold: 0.6 },
    );
    box.querySelectorAll("[data-i]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [cat, data]);

  if (!data) return <LoadState error={error} />;
  const all = data.idiom;

  if (!cat) {
    return (
      <div>
        <PageHead eyebrow="成语 · 사자성어" title="2030 실전 사자성어" sub="2030 세대가 실제로 쓰는 사자성어 100개 — 주제를 골라 카드뉴스를 옆으로 넘겨 보세요." />
        <div className="grid grid-cols-2 gap-3">
          {IDIOM_CATS.map(([c, l]) => {
            const th = IDIOM_THEME[c];
            return (
              <button
                key={c}
                type="button"
                onClick={() => setCat(c)}
                className="card-pop flex min-h-[132px] flex-col items-start justify-end rounded-xl3 p-4 text-left text-white"
                style={{ background: `linear-gradient(150deg, ${th.c1}, ${th.c2})` }}
              >
                <span className="text-3xl" aria-hidden>
                  {th.e}
                </span>
                <span className="mt-2 text-[11px] font-semibold opacity-85">2030 실전 사자성어</span>
                <span className="text-[15px] font-bold leading-tight">{l}</span>
                <span className="text-[12px] opacity-85">{all.filter((t) => t.cat === c).length}개 성어</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const list = all.filter((t) => t.cat === cat);
  return (
    <div>
      <div className="mb-3 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setCat(null)}
          className="rounded-lg border border-line2 bg-raise px-2.5 py-1 text-[12px] font-semibold text-bodytx hover:text-ink"
        >
          ← 주제
        </button>
        <b className="text-ink">{IDIOM_LABEL[cat]}</b>
        <span className="ml-auto font-mono text-[12px] text-muted">
          {idx + 1} / {list.length}
        </span>
      </div>
      <div ref={deck} className="hsk-hsnap pb-2">
        {list.map((t, i) => {
          const th = IDIOM_THEME[t.cat];
          return (
            <article key={t.h} data-i={i} className="hsk-card overflow-hidden">
              <IdiomArt h={t.h} className="block aspect-[5/3] w-full" />
              <div className="p-5 text-white" style={{ background: `linear-gradient(150deg, ${th.c1}, ${th.c2})` }}>
                <span className="rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-semibold">{IDIOM_LABEL[t.cat]}</span>
                <div lang="zh" className="mt-3 font-cn text-[40px] font-bold leading-tight">
                  {t.h}
                </div>
                <div className="font-serif text-[15px] italic opacity-90">{t.p}</div>
                <SpeakButton text={t.h} small className="mt-3 !border-white/40 !bg-white/15 !text-white" />
              </div>
              <div className="space-y-3 p-5">
                <div>
                  <p className="text-[11px] font-bold text-muted">사전적 의미</p>
                  <p className="text-[14px] text-ink">{t.k}</p>
                </div>
                <div className="rounded-xl bg-seal-soft p-3">
                  <p className="text-[11px] font-bold text-seal">2030 실생활 뉘앙스</p>
                  <p className="text-[14px] text-ink">{t.note}</p>
                </div>
                {t.ex?.map((x) => (
                  <div key={x.z} className="border-l-2 border-line2 pl-3">
                    <Rich html={highlightTerm(x.z, t.h)} className="font-cn-sans text-[15px] text-ink" />
                    <p className="font-serif text-[12.5px] italic text-bodytx">{x.p}</p>
                    <p className="text-[12.5px] text-bodytx">{x.k}</p>
                  </div>
                ))}
              </div>
            </article>
          );
        })}
      </div>
      {idx === 0 && <p className="mt-1 text-center text-[12px] text-muted">◀ 옆으로 넘기기 ▶</p>}
    </div>
  );
}
