import HotwordPractice from '@/components/hsk-practice/HotwordPractice'

// 今日热词 '이 단어로 연습해 볼까요!' — 조사해 둔 신조어로 AI 없이 연습(익히기·뜻·빈칸·어순·내 문장)
export default async function Page(props: { searchParams: Promise<{ h?: string }> }) {
  const sp = await props.searchParams
  return <HotwordPractice term={sp.h ?? null} />
}
