import { describe, expect, it } from 'vitest'
import { badge30, classify30, coverage30, PARTS30 } from './exam30'

describe('PARTS30 — 공식 샘플 문항 번호', () => {
  it('급수·영역마다 번호가 이어지고 합계가 맞다', () => {
    for (const lv of [5, 6] as const) {
      const ps = PARTS30.filter((p) => p.lv === lv)
      ps.forEach((p, i) => {
        expect(p.nums[1] - p.nums[0] + 1).toBe(p.count)
        if (i > 0) expect(p.nums[0]).toBe(ps[i - 1].nums[1] + 1)
      })
      const sum = (sec: string) => ps.filter((p) => p.sec === sec).reduce((a, p) => a + p.count, 0)
      expect([sum('listen'), sum('read'), sum('write')]).toEqual(lv === 5 ? [35, 35, 2] : [40, 40, 2])
    }
  })
})

describe('classify30', () => {
  it('5급 듣기: 대화는 1부분, 혼자 말하는 글은 2부분', () => {
    expect(classify30('listen', { q: '男的是什么意思？', o: [], lv: 5, audio: '女：下雨了。 男：放心吧。' }).part).toBe('L5-1')
    expect(classify30('listen', { q: '11. 小林遇到了什么问题？', o: [], lv: 5, audio: '小林大学毕业后……' }).part).toBe('L5-2')
  })
  it('6급 듣기: 내용 일치 1부분, 번호 붙은 묶음 2부분, 대화 3부분', () => {
    expect(classify30('listen', { q: '与内容一致的是：', o: [], lv: 6, audio: '……', kind: 'exam' })).toMatchObject({ part: 'L6-1', fit: 'fit', past20: true })
    expect(classify30('listen', { q: '这段话主要说明：', o: [], lv: 6, audio: '……' })).toMatchObject({ part: 'L6-1', fit: 'near' })
    expect(classify30('listen', { q: '16. 调查发现了什么？', o: [], lv: 6, audio: '近日……' }).part).toBe('L6-2')
    expect(classify30('listen', { q: '男的认为：', o: [], lv: 6, audio: '女：您好。男：你好。' }).part).toBe('L6-3')
  })
  it('독해: 조합형 빈칸·한 문장 빈칸·3문장 배열은 연습용, 병문·문장 완성은 2.0 형식', () => {
    expect(classify30('cloze', { q: '', o: ['a / b', 'c / d'], lv: 6 })).toMatchObject({ part: 'R6-1', fit: 'near' })
    expect(classify30('cloze', { q: '', o: ['挡住了路', '十分矛盾'], lv: 5 })).toMatchObject({ part: 'R5-1', fit: 'fit' })
    expect(classify30('fill', { q: '', o: [], lv: 5 })).toMatchObject({ part: 'R5-1', fit: 'near' })
    expect(classify30('order', { q: 'A. 甲<br>B. 乙<br>C. 丙', o: [], lv: 6 })).toMatchObject({ part: 'R5-2', fit: 'near' })
    expect(classify30('order', { q: 'A. 甲<br>B. 乙<br>C. 丙<br>D. 丁<br>E. 戊', o: [], lv: 5 })).toMatchObject({ part: 'R5-2', fit: 'fit' })
    expect(classify30('read', { q: '', o: [], lv: 6, sub: 'insert' })).toMatchObject({ part: 'R6-2', fit: 'fit' })
    expect(classify30('read', { q: '', o: [], lv: 6 })).toMatchObject({ part: 'R6-3', fit: 'fit' })
    expect(classify30('bing', { q: '', o: [], lv: 6 }).fit).toBe('old')
    expect(classify30('build', { q: '', o: [], lv: 5 }).fit).toBe('old')
  })
  it('수업 문법 유형은 시험 파트가 아니고 표시도 없다', () => {
    const t = classify30('zhuwei', { q: '', o: [], lv: 5 })
    expect(t.fit).toBe('class')
    expect(badge30(t)).toBe('')
  })
})

describe('badge30', () => {
  it('파트 이름을 붙여 짧게 보여 준다', () => {
    expect(badge30({ fit: 'fit', part: 'R5-2' })).toBe('3.0 5급 독해 2부분 · 문장 배열')
    expect(badge30({ fit: 'near', part: 'R6-1' })).toBe('3.0 6급 독해 1부분 · 지문 빈칸 연습')
    expect(badge30({ fit: 'old', past20: true })).toBe('2.0 기출 · 3.0에서 빠진 형식')
  })
})

describe('coverage30', () => {
  it('시험 유형만 세고 수업 문법은 빼고 센다', () => {
    const c = coverage30({
      listen: [{ q: '', o: [], lv: 5, audio: '男：a 女：b' }],
      read: [{ q: '', o: [], lv: 5 }],
      bing: [{ q: '', o: [], lv: 6, kind: 'exam' }],
      zhuwei: [{ q: '', o: [], lv: 5 }],
      order: [{ q: 'A. 1<br>B. 2<br>C. 3<br>D. 4<br>E. 5', o: [], lv: 5 }],
    })
    const row = (k: string) => c.rows.find((r) => r.part.key === k)!
    expect(row('L5-1').fit).toBe(1)
    expect(row('R5-3').fit).toBe(1)
    expect(row('R5-2').fit).toBe(5)
    expect(c.old).toBe(1)
    expect(c.past20).toBe(1)
  })
})
