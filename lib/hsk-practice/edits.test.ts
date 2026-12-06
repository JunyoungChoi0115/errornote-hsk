import { describe, it, expect } from 'vitest'
import { applyEdit, mergeEdits, mergeEditsInPlace } from './edits'
import { isRight } from './answer'
import type { Question, QuestionBank } from './types'

const open: Question = { id: 'o1', q: 'q', o: ['没去'], a: 0, e: '원래 해설', lv: 5, kind: 'original', ui: 'type', acc: ['没有去'] }
const mcq: Question = { id: 'm1', q: 'q', o: ['A', 'B', 'C'], a: 0, e: 'x', lv: 4, kind: 'original' }
const bank = { final: [open], reading: [mcq] } as unknown as QuestionBank

describe('applyEdit', () => {
  it('직접 쓰기: 정답·허용 답·해설을 바꾸고 채점에 반영', () => {
    const q = applyEdit(open, { answer: '没去过', acc: ['从来没去过'], e: '새 해설' })
    expect(q.o).toEqual(['没去过'])
    expect(q.e).toBe('새 해설')
    expect(isRight(q, '没去过')).toBe(true)
    expect(isRight(q, '从来没去过')).toBe(true)
    expect(isRight(q, '没有去')).toBe(false) // acc 를 통째로 교체
    expect(isRight(q, '没去')).toBe(false)
  })
  it('보기 고르기: 정답 번호만 바꾼다(범위 밖은 무시)', () => {
    expect(applyEdit(mcq, { a: 2 }).a).toBe(2)
    expect(applyEdit(mcq, { a: 9 }).a).toBe(0)
    expect(applyEdit(mcq, { answer: 'zzz' }).o).toEqual(['A', 'B', 'C'])
  })
  it('null 이면 원본 유지', () => {
    const q = applyEdit(open, { answer: null, a: null, e: null, acc: null })
    expect(q).toEqual(open)
  })
})

describe('mergeEdits', () => {
  it('고친 문항만 복사하고 원본 은행은 그대로', () => {
    const out = mergeEdits(bank, { o1: { answer: '没去过' } })
    expect(out.final[0].o).toEqual(['没去过'])
    expect(bank.final[0].o).toEqual(['没去'])
    expect(out.reading[0]).toBe(bank.reading[0])
  })
  it('in place', () => {
    const b = structuredClone(bank)
    mergeEditsInPlace(b, { m1: { a: 1 } })
    expect(b.reading[0].a).toBe(1)
  })
})
