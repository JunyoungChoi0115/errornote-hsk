import HotwordPractice from '@/components/hsk-practice/HotwordPractice'

// 今日热词 '문장으로 표현해 볼까요!' — AI 없이 하는 단어 연습(익히기·뜻·빈칸·어순·내 문장)
export default async function Page(props: { searchParams: Promise<{ id?: string }> }) {
  const sp = await props.searchParams
  return <HotwordPractice hotwordId={sp.id ?? null} />
}
