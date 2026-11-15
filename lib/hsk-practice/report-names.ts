import { createAdminClient } from '@/lib/supabase'

// 학생은 다른 학생 프로필을 못 읽고, 교수는 내 반이 아닌 학생 프로필을 못 읽는다 →
// 받은 풀이에 보낸 학생 이름이 비면 서버 권한으로 이름·학번만 채운다.
type Who = { name: string | null; student_id: string | null } | null
export async function fillStudentNames<T extends { student_id?: string; profiles: unknown }>(rows: T[]): Promise<T[]> {
  const miss = [...new Set(rows.filter((r) => !r.profiles && r.student_id).map((r) => r.student_id as string))]
  if (!miss.length) return rows
  const { data } = await createAdminClient().from('profiles').select('id, name, student_id').in('id', miss)
  const m = new Map(((data ?? []) as { id: string; name: string | null; student_id: string | null }[]).map((p) => [p.id, { name: p.name, student_id: p.student_id } as Who]))
  return rows.map((r) => (r.profiles || !r.student_id ? r : { ...r, profiles: m.get(r.student_id) ?? null }))
}
