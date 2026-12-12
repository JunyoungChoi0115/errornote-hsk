import { describe, expect, it } from 'vitest'
import { drawGrouped, mock30Minutes, mock30Plan, mock30Writes, partPool, startPartQuiz, usableCount } from './exam30-quiz'
import type { Question, QuestionBank, QuizItem } from './types'

const li = (id: string, q: string, audio: string, lv = 6): Question => ({ id, q, o: ['a', 'b'], a: 0, e: '', lv, kind: 'original', audio })

describe('partPool', () => {
  it('파트에 맞는 문항만, 3.0 형식과 연습용을 나눠 담는다', () => {
    const bank = {
      listen: [li('d1', '男的认为：', '女：a 男：b'), li('n1', '与内容一致的是：', 'x'), li('n2', '这段话主要说明：', 'y')],
    } as unknown as QuestionBank
    expect(partPool(bank, 'L6-3').fit.map((x) => x.id)).toEqual(['d1'])
    const p1 = partPool(bank, 'L6-1')
    expect(p1.fit.map((x) => x.id)).toEqual(['n1'])
    expect(p1.near.map((x) => x.id)).toEqual(['n2'])
  })
})

describe('drawGrouped', () => {
  const mk = (id: string, q: string, audio?: string): QuizItem => ({ id, mode: 'listen', q, o: [], a: 0, e: '', audio })
  it('같은 녹음 문항은 붙이고 번호 순서로 둔다', () => {
    const items = [mk('c', '11. 셋', 'A'), mk('x', '단독', 'B'), mk('a', '9. 하나', 'A'), mk('b', '10. 둘', 'A')]
    for (let k = 0; k < 20; k++) {
      const out = drawGrouped(items, 10).map((x) => x.id)
      const i = out.indexOf('a')
      expect(out.slice(i, i + 3)).toEqual(['a', 'b', 'c'])
      expect(out.length).toBe(4)
    }
  })
  it('묶음을 자르지 않고, 첫 묶음이 커도 하나는 낸다', () => {
    const items = [mk('a', '1.', 'A'), mk('b', '2.', 'A'), mk('c', '3.', 'A')]
    expect(drawGrouped(items, 2).length).toBe(3)
  })
})

describe('startPartQuiz', () => {
  it('공개 전(기본값)에는 v30 시범 문항이 빠진다', () => {
    const bank = { listen: [{ ...li('t', '男的认为：', '女：a 男：b'), v30: true }] } as unknown as QuestionBank
    expect(startPartQuiz(bank, 'L6-3', 10)).toEqual([])
  })
})

describe('mock30Plan', () => {
  it('정식은 공식 문항 수 그대로(5급 70·6급 80, 쓰기 제외)', () => {
    expect(mock30Plan(5).reduce((a, p) => a + p.qs, 0)).toBe(70)
    expect(mock30Plan(6).reduce((a, p) => a + p.qs, 0)).toBe(80)
  })
  it('미니는 모든 파트를 최소 1문항씩, 대략 n 문항으로', () => {
    for (const n of [15, 30, 45]) {
      const plan = mock30Plan(5, n)
      expect(plan.length).toBe(5)
      expect(plan.every((p) => p.qs >= 1)).toBe(true)
      const sum = plan.reduce((a, p) => a + p.qs, 0)
      expect(Math.abs(sum - n) <= 3).toBe(true)
    }
  })
})

describe('drawGrouped per', () => {
  it('글마다 정해진 수만큼만, 번호 순서대로 뽑는다(5급 듣기 2부분 = 2문항)', () => {
    const mk = (a: string, n: number) =>
      Array.from({ length: n }, (_, k) => ({ id: `${a}${k}`, mode: 'listen', q: `${20 + k}. 问题`, o: ['a', 'b', 'c', 'd'], a: 0, e: '', audio: a }) as QuizItem)
    const items = [...mk('甲', 3), ...mk('乙', 3), ...mk('丙', 5), ...mk('丁', 1)]
    const out = drawGrouped(items, 4, 2)
    expect(out.length).toBe(4)
    expect(out[0].audio).toBe(out[1].audio)
    expect(out[2].audio).toBe(out[3].audio)
    expect(out.some((x) => x.audio === '丁')).toBe(false)
    expect(Number(out[0].q.split('.')[0]) < Number(out[1].q.split('.')[0])).toBe(true)
    expect(usableCount(items, 2)).toBe(6)
  })
})

describe('mock30 시간·쓰기', () => {
  it('정식은 실제 시험 시간, 미니는 비율대로', () => {
    expect(mock30Minutes(5, undefined, [0, 1])).toEqual({ listen: 25, read: 35, write: 40 })
    expect(mock30Minutes(6, undefined, [0, 1])).toEqual({ listen: 30, read: 40, write: 45 })
    const m = mock30Minutes(5, 30, [1])
    expect(m.listen > 5).toBe(true)
    expect(m.listen < 25).toBe(true)
    expect(m.write).toBe(27)
  })
  it('쓰기는 72문항 중 2문항 비율', () => {
    expect(mock30Writes()).toEqual([0, 1])
    expect(mock30Writes(15)).toEqual([])
    expect(mock30Writes(30, () => 0.1)).toEqual([0])
    expect(mock30Writes(45, () => 0.9)).toEqual([1])
  })
})
