import DailyWriting from "@/components/hsk-practice/DailyWriting";

// 오늘의 작문 — 날마다 바뀌는 주제로 짧은 단문 연습 (무료, AI 없이 자동 점검 + 모범 답안)
export default async function Page(props: { searchParams: Promise<{ d?: string }> }) {
  const sp = await props.searchParams;
  return <DailyWriting date={sp.d ?? null} />;
}
