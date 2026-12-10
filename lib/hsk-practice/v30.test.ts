import { describe, expect, it } from 'vitest'
import { v30Allowed } from './v30'
import { isAllowedQuestion, pickQuestionIds, validateIds } from './assignment'
import { modeCount } from './quiz'
import type { Question, QuestionBank } from './types'

const base: Question = { id: 'a', q: 'q', o: ['x', 'y'], a: 0, e: '', lv: 6, kind: 'original' }
const trial: Question = { ...base, id: 'b', v30: true }
const bank = { read: [base, trial] } as unknown as QuestionBank

describe('HSK 3.0 시범 문항 공개 스위치', () => {
  it('시범 문항은 공개했을 때만 통과, 일반 문항은 늘 통과', () => {
    expect(v30Allowed(base, false)).toBe(true)
    expect(v30Allowed(trial, false)).toBe(false)
    expect(v30Allowed(trial, true)).toBe(true)
    expect(isAllowedQuestion(trial, false)).toBe(false)
  })
  it('기본값(서버·공개 전)에는 문제 목록·과제 고르기에서 빠진다', () => {
    expect(modeCount(bank, 'read', 'all')).toBe(1)
    expect(pickQuestionIds(bank, ['read'], 'all', 10)).toEqual(['a'])
    expect(validateIds(bank, ['a', 'b'])).toEqual(['a'])
  })
  it('서버가 allow30 을 넘기면 배포할 수 있다', () => {
    expect(validateIds(bank, ['a', 'b'], 50, true)).toEqual(['a', 'b'])
    expect(pickQuestionIds(bank, ['read'], 'all', 10, true).sort()).toEqual(['a', 'b'])
  })
})
