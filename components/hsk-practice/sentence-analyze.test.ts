import { describe, expect, it } from 'vitest'
import { analyzeSentence, buildLevelDict, segment, splitSentences } from './sentence-analyze'

// 작은 급수표(실제 hsk30lv.json 과 같은 모양)
const dict = buildLevelDict({
  lv: {
    '1': '我|他|们|学习|写|听|很|多|了|吃|饭|去|学校|的|人|来|说|不|对|天|白天|上班|觉得|非常|高兴|早上|起床|好吃',
    '2': '就|考试|然后|但是|所以|因为|虽然',
    '3': '只有|努力|作业|一边|音乐|方便|然后|服务员|热情|常常',
    '4': '通过|许多|不管|餐厅',
    '5': '写作|十分|往往|认为|兴奋',
    '6': '业|之所以|格外',
    '7': '对白|天上',
  },
})

describe('segment', () => {
  it('양방향 최대 일치로 写作业·白天上班을 바르게 자른다', () => {
    expect(segment('他写作业', dict).tokens.map((t) => t.w)).toEqual(['他', '写', '作业'])
    expect(segment('对白天上班的人', dict).tokens.map((t) => t.w)).toEqual(['对', '白天', '上班', '的', '人'])
  })
})

describe('analyzeSentence', () => {
  it('只有…就 섞임은 오류, 只有…才 안내는 겹쳐 나오지 않는다', () => {
    const r = analyzeSentence('只有努力学习，就能通过考试。', 0, 5, dict)
    expect(r.verdict).toBe('error')
    expect(r.checks.map((c) => c.title)).toEqual(['只有…就 섞임'])
  })
  it('一边 한 번·了 세 번·然后 반복을 짚는다', () => {
    expect(analyzeSentence('他一边听音乐写作业。', 0, 5, dict).checks.map((c) => c.title)).toContain('一边…一边')
    const t = analyzeSentence('我早上起床，然后我吃了饭，然后我去了学校了。', 0, 5, dict).checks.map((c) => c.title)
    expect(t).toEqual(expect.arrayContaining(['了가 많아요', '然后 반복']))
  })
  it('급수 맞춤 추천은 목표 급수 안의 말만, 위치와 함께', () => {
    const s = '这家餐厅的菜非常好吃，服务员也非常热情，所以我们常常去。'
    const r = analyzeSentence(s, 10, 5, dict)
    const up = Object.fromEntries(r.upgrades.map((u) => [u.from, u]))
    expect(up['非常'].to).toEqual(['十分'])
    expect(up['非常'].index).toBe(10 + s.indexOf('非常'))
    expect(up['常常'].to).toEqual(['往往'])
  })
  it('之所以 속 所以는 추천하지 않고, 급수 초과는 앞뒤 자르기가 같을 때만', () => {
    const r = analyzeSentence('他之所以高兴，是因为通过了考试。', 0, 5, dict)
    expect(r.upgrades.some((u) => u.from === '所以')).toBe(false)
    expect(r.overWords.map((o) => o.w)).toEqual(['之所以'])
    expect(analyzeSentence('对白天上班的人', 0, 5, dict).overWords).toEqual([])
  })
})

describe('splitSentences', () => {
  it('。！？로 나눈다', () => {
    expect(splitSentences('我很好。你呢？他也好').map((x) => x.s)).toEqual(['我很好。', '你呢？', '他也好'])
  })
})
