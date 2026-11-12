// 교수자용 반별 HSK 학습 현황 — 학생 hsk_progress(JSON)·단어장·HSK 과제 제출을 모아 계산한다.
// 호출하는 쪽이 '이 교수의 반'임을 먼저 확인한 뒤에 쓴다(서비스 권한으로 읽음).
// (새 파일: lib/ 기존 로직은 건드리지 않는다)
import { createAdminClient } from '@/lib/supabase'
import { DAY, learnedCount, matureCount, normProgress, streakCount, todayStr } from '@/lib/hsk-practice/progress'
import { QLABEL_KO, QLABEL } from '@/lib/hsk-practice/constants'

export interface StudentHskStat {
  id: string
  name: string
  enrolledAt: string
  /** 최근 7일 단어 학습(새 단어+복습) */
  weekLearn: number
  /** 최근 7일 푼 문제 / 맞힌 문제 */
  weekQuiz: number
  weekCorrect: number
  /** 전체 정답률(0~1, 문제를 안 풀었으면 null) */
  accuracy: number | null
  streak: number
  activeDays: number
  lastActive: string | null
  words: number
  matureWords: number
  wrongCount: number
  /** 가장 약한 문제 유형(5문항 이상 푼 유형 중 정답률 최저) */
  weakest: { mode: string; label: string; rate: number } | null
  vocabCount: number
  /** HSK 과제 — 낸 수 / 받은 과제 수, 평균 점수(%) */
  submitted: number
  avgScore: number | null
}

export interface ClassHskSummary {
  classId: string
  students: StudentHskStat[]
  assignmentCount: number
  /** 최근 7일 한 번이라도 학습한 학생 수 */
  activeThisWeek: number
  weekQuiz: number
  weekAccuracy: number | null
  /** 반 전체에서 가장 많이 틀리는 유형 */
  weakModes: { mode: string; label: string; rate: number; seen: number }[]
}

const label = (m: string) => QLABEL_KO[m] ?? QLABEL[m] ?? m

export async function loadClassHskSummaries(classIds: string[], anonymous = '이름 없음'): Promise<Map<string, ClassHskSummary>> {
  const out = new Map<string, ClassHskSummary>()
  if (classIds.length === 0) return out
  const db = createAdminClient()

  const { data: enr } = await db
    .from('enrollments')
    .select('class_id, student_id, enrolled_at')
    .in('class_id', classIds)
  const enrollments = (enr ?? []) as { class_id: string; student_id: string; enrolled_at: string }[]
  const studentIds = [...new Set(enrollments.map((e) => e.student_id))]

  const [{ data: profs }, { data: progs }, { data: vocab }, { data: asg }] = await Promise.all([
    studentIds.length ? db.from('profiles').select('id, name').in('id', studentIds) : Promise.resolve({ data: [] }),
    studentIds.length ? db.from('hsk_progress').select('student_id, data').in('student_id', studentIds) : Promise.resolve({ data: [] }),
    studentIds.length ? db.from('vocabulary').select('student_id').in('student_id', studentIds) : Promise.resolve({ data: [] }),
    db.from('hsk_assignments').select('id, class_id').in('class_id', classIds),
  ])
  const assignments = (asg ?? []) as { id: string; class_id: string }[]
  const { data: subs } = assignments.length
    ? await db.from('hsk_assignment_submissions').select('assignment_id, student_id, score, total').in('assignment_id', assignments.map((a) => a.id))
    : { data: [] }

  const nameOf = new Map(((profs ?? []) as { id: string; name: string | null }[]).map((p) => [p.id, p.name]))
  const progOf = new Map(((progs ?? []) as { student_id: string; data: unknown }[]).map((p) => [p.student_id, normProgress(p.data)]))
  const vocabCount = new Map<string, number>()
  ;((vocab ?? []) as { student_id: string }[]).forEach((v) => vocabCount.set(v.student_id, (vocabCount.get(v.student_id) ?? 0) + 1))
  const classOfAsg = new Map(assignments.map((a) => [a.id, a.class_id]))
  const subsRows = (subs ?? []) as { assignment_id: string; student_id: string; score: number; total: number }[]

  const base = new Date()
  base.setHours(0, 0, 0, 0)
  const last7 = Array.from({ length: 7 }, (_, i) => todayStr(new Date(base.getTime() - i * DAY)))

  for (const cid of classIds) {
    const modeAgg = new Map<string, { seen: number; correct: number }>()
    const students: StudentHskStat[] = enrollments
      .filter((e) => e.class_id === cid)
      .map((e) => {
        const p = progOf.get(e.student_id)
        let weekLearn = 0
        let weekQuiz = 0
        let weekCorrect = 0
        let seen = 0
        let correct = 0
        let weakest: StudentHskStat['weakest'] = null
        let activeDays = 0
        let lastActive: string | null = null
        if (p) {
          for (const d of last7) {
            const r = p.daily[d]
            if (!r) continue
            weekLearn += (r.n || 0) + (r.r || 0)
            weekQuiz += r.q || 0
            weekCorrect += r.qc || 0
          }
          const days = Object.keys(p.daily)
            .filter((k) => {
              const r = p.daily[k]
              return (r.n || 0) + (r.r || 0) + (r.q || 0) > 0
            })
            .sort()
          activeDays = days.length
          lastActive = days[days.length - 1] ?? null
          for (const [m, s] of Object.entries(p.quiz.stats)) {
            seen += s.seen
            correct += s.correct
            const a = modeAgg.get(m) ?? { seen: 0, correct: 0 }
            a.seen += s.seen
            a.correct += s.correct
            modeAgg.set(m, a)
            if (s.seen >= 5) {
              const rate = s.correct / s.seen
              if (!weakest || rate < weakest.rate) weakest = { mode: m, label: label(m), rate }
            }
          }
        }
        const mySubs = subsRows.filter((s) => s.student_id === e.student_id && classOfAsg.get(s.assignment_id) === cid)
        const scored = mySubs.filter((s) => s.total > 0)
        return {
          id: e.student_id,
          name: nameOf.get(e.student_id) || anonymous,
          enrolledAt: e.enrolled_at,
          weekLearn,
          weekQuiz,
          weekCorrect,
          accuracy: seen > 0 ? correct / seen : null,
          streak: p ? streakCount(p) : 0,
          activeDays,
          lastActive,
          words: p ? learnedCount(p) : 0,
          matureWords: p ? matureCount(p) : 0,
          wrongCount: p ? Object.keys(p.quiz.wrong).length : 0,
          weakest,
          vocabCount: vocabCount.get(e.student_id) ?? 0,
          submitted: new Set(mySubs.map((s) => s.assignment_id)).size,
          avgScore: scored.length ? scored.reduce((a, s) => a + s.score / s.total, 0) / scored.length : null,
        }
      })
      .sort((a, b) => b.weekLearn + b.weekQuiz - (a.weekLearn + a.weekQuiz) || (b.lastActive ?? '').localeCompare(a.lastActive ?? ''))

    const wq = students.reduce((a, s) => a + s.weekQuiz, 0)
    const wc = students.reduce((a, s) => a + s.weekCorrect, 0)
    out.set(cid, {
      classId: cid,
      students,
      assignmentCount: assignments.filter((a) => a.class_id === cid).length,
      activeThisWeek: students.filter((s) => s.weekLearn + s.weekQuiz > 0).length,
      weekQuiz: wq,
      weekAccuracy: wq > 0 ? wc / wq : null,
      weakModes: [...modeAgg.entries()]
        .filter(([, a]) => a.seen >= 10)
        .map(([m, a]) => ({ mode: m, label: label(m), rate: a.correct / a.seen, seen: a.seen }))
        .sort((x, y) => x.rate - y.rate)
        .slice(0, 3),
    })
  }
  return out
}
