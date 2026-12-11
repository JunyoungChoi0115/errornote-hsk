import { describe, expect, it } from 'vitest'
import { autoGrade, choicesFor, clozeOf, isMastered, pickTask } from './card30'
import type { SrsCard } from './types'

const card = (o: Partial<SrsCard>): SrsCard => ({ state: 'review', ease: 2.5, interval: 1, reps: 1, ...o })

describe('pickTask', () => {
  it('처음 보는 카드는 한자→뜻, 맞힐수록 예문 빈칸 → 발음 → 뜻→한자', () => {
    expect(pickTask(undefined, true)).toBe('meaning')
    expect(pickTask(card({ reps: 1 }), true)).toBe('cloze')
    expect(pickTask(card({ reps: 2 }), true)).toBe('listen')
    expect(pickTask(card({ reps: 3 }), true)).toBe('reverse')
    expect(pickTask(card({ reps: 4 }), true)).toBe('meaning')
  })
  it('예문이 없으면 빈칸 대신 뜻→한자', () => {
    expect(pickTask(card({ reps: 1 }), false)).toBe('reverse')
  })
})

describe('clozeOf', () => {
  it('한 줄 예문에서 단어를 빈칸으로', () => {
    expect(clozeOf('这次培训对新员工很有帮助。', '培训')).toBe('这次＿＿对新员工很有帮助。')
  })
  it('여러 줄·너무 짧은 문장·단어가 없는 문장은 쓰지 않는다', () => {
    expect(clozeOf('A：你好\nB：培训', '培训')).toBeNull()
    expect(clozeOf('培训。', '培训')).toBeNull()
    expect(clozeOf('今天天气很好，我们去公园。', '培训')).toBeNull()
  })
})

describe('choicesFor', () => {
  const pool: [string, string][] = [['培训', '훈련하다'], ['相对', '상대적이다'], ['此时', '이때'], ['旅行社', '여행사'], ['表达', '표현하다']]
  it('보기 3개에 정답이 하나', () => {
    const c = choicesFor('meaning', '培训', '훈련하다', pool)
    expect(c.length).toBe(3)
    expect(c.filter((x) => x.key === '培训').length).toBe(1)
    expect(c.find((x) => x.key === '培训')!.text).toBe('훈련하다')
  })
  it('한자 보기는 글자 수가 같은 단어로 고른다', () => {
    for (let k = 0; k < 20; k++) {
      const c = choicesFor('reverse', '培训', '훈련하다', pool)
      expect(c.every((x) => x.text.length === 2)).toBe(true)
    }
  })
})

describe('autoGrade', () => {
  it('틀리면 0, 새 카드는 맞혀도 2, 복습 카드는 빨리 맞히면 3', () => {
    expect(autoGrade(false, 1000, undefined)).toBe(0)
    expect(autoGrade(true, 1000, undefined)).toBe(2)
    expect(autoGrade(true, 2000, card({}))).toBe(3)
    expect(autoGrade(true, 9000, card({}))).toBe(2)
  })
  it('세 번 이상 맞힌 복습 카드 = 익힘', () => {
    expect(isMastered(card({ reps: 3 }))).toBe(true)
    expect(isMastered(card({ reps: 2 }))).toBe(false)
  })
})
