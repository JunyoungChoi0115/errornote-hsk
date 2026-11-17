import type { Metadata } from "next";
import HskEntryCard from "../learn/_components/HskEntryCard";
import { loadLearnData } from "@/lib/student-dashboard";

// 실전 HSK 입장 — 예전엔 홈 한가운데 있던 카드를 따로 뺐다(홈 바로가기·왼쪽 메뉴에서 들어온다).
export const metadata: Metadata = { title: "실전 HSK · errornote" };

export default async function HskEntryPage() {
  const data = await loadLearnData().catch(() => null);
  return (
    <div className="mx-auto max-w-[560px] space-y-4">
      <header>
        <p className="hsk-eyebrow">实战 · 실전 HSK</p>
        <h1 className="mt-1 text-xl font-extrabold text-ink">실전 HSK</h1>
        <p className="mt-1 text-sm text-bodytx">급수·영역·모드를 고르고 실제 시험처럼 풀어요.</p>
      </header>
      <HskEntryCard chapterId={data?.today.chapterId ?? 1} />
    </div>
  );
}
