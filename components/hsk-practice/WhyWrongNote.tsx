"use client";

import { useWhyWrong } from "./why-wrong";

/** 고른 보기가 틀렸을 때 그 이유 한 줄 */
export default function WhyWrongNote({ correct, chosen, className = "" }: { correct: string; chosen: string | null | undefined; className?: string }) {
  const whyWrong = useWhyWrong();
  const why = whyWrong(correct, chosen);
  if (!why) return null;
  return (
    <div className={`rounded-lg border border-terra/30 bg-terra-soft/30 p-2.5 ${className}`}>
      <p className="text-[11px] font-semibold text-terra-dark">고른 답이 틀린 이유</p>
      <p className="mt-0.5 text-sm text-ink">{why}</p>
    </div>
  );
}
