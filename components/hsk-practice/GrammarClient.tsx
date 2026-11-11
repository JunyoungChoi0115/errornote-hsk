"use client";

import { useEffect, useState } from "react";
import { useHskData } from "@/lib/hsk-practice/data";
import { LoadState, PageHead } from "./ui";

// 문법 강의 노트 — 중국어 문장성분 8편(ClassAuto 〈중국어 필수 문장성분〉 강의와 함께 보는 글).

export default function GrammarClient() {
  const { data, error } = useHskData("grammar");
  // 홈 '핵심 학습'에서 /grammar#g3 처럼 들어오면 그 편을 펼치고, 마지막으로 펼친 편을 기억(이어 읽기)
  const [openIdx, setOpenIdx] = useState(0);
  useEffect(() => {
    const m = /^#g(\d+)$/.exec(window.location.hash);
    if (m) setOpenIdx(Number(m[1]));
  }, []);
  useEffect(() => {
    if (!data || !openIdx) return;
    document.getElementById(`g${openIdx}`)?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [data, openIdx]);
  const remember = (i: number) => {
    try {
      window.localStorage.setItem("en-grammar-last-v1", String(i));
    } catch {
      /* 저장소 없음 */
    }
  };
  if (!data) return <LoadState error={error} />;
  return (
    <div>
      <PageHead
        eyebrow="语法 · 문법 강의 노트"
        title="중국어 문장성분, 기사로 읽기"
        sub="ClassAuto 강의 〈중국어 필수 문장성분〉(중국어번역작문 2주차)과 함께 보면 좋아요. 문장을 이루는 6가지 성분을 예문과 함께 정리했어요."
      />
      <section className="hsk-card accent p-4 sm:p-5">
        <p className="hsk-eyebrow">문장성분 8편</p>
        <h2 className="mt-1 text-[20px] text-ink">주어부터 보어까지 — 중국어 문장 조립법</h2>
        <p className="mt-1 text-[13px] text-bodytx">제목을 눌러 펼쳐보세요. 순서대로 읽으면 한 문장을 완성해 나가는 흐름으로 이어져요.</p>
        <div className="mt-4 divide-y divide-hairline border-t border-hairline">
          {data.grammar.articles.map((a, i) => (
            <details
              key={`${a.title}-${openIdx}`}
              id={`g${i}`}
              open={i === openIdx}
              onToggle={(e) => (e.currentTarget as HTMLDetailsElement).open && remember(i)}
              className="group scroll-mt-20 py-3"
            >
              <summary className="flex cursor-pointer list-none items-start gap-3">
                <span className="mt-0.5 w-[5.5em] flex-none text-[11.5px] font-bold text-seal">{a.eyebrow}</span>
                <span className="min-w-0 flex-1 font-serif text-[16px] font-semibold text-ink">{a.title}</span>
                <span className="text-muted transition-transform group-open:rotate-180" aria-hidden>
                  ▾
                </span>
              </summary>
              <div
                className="hsk-article mt-3 text-[14px] leading-[1.8] text-bodytx"
                // 데이터 파일(grammar.json)의 정적 강의 노트 HTML
                dangerouslySetInnerHTML={{ __html: a.html }}
              />
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
