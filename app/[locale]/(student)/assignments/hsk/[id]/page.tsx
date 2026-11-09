import HskAssignmentPage from '@/components/hsk-practice/HskAssignmentPage'

// 과제 탭 → 교수님이 배포한 HSK 문제 세트 1개 (온라인 풀이 · 결과 · PDF)
export default async function Page(props: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ view?: string }>
}) {
  const [{ id }, sp] = await Promise.all([props.params, props.searchParams])
  return <HskAssignmentPage id={id} view={sp.view === 'pdf' ? 'pdf' : 'solve'} />
}
