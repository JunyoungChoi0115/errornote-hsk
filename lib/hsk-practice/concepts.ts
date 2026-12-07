// 실전 HSK '개념 학습' 무료 모드 — 문법 강의 노트(grammar.json) + 개념 설명 + 문제은행 예제·확인 문제를 묶는다.
// AI 없이 동작한다. 영역(듣기·독해·쓰기)마다 맞는 개념 단원을 고른다.

import type { Question, QuestionBank, QuizItem, QuizMode } from './types'
import { isAllowedQuestion } from './assignment'

export type ConceptArea = 'listening' | 'reading' | 'writing'

export interface ConceptUnit {
  id: string
  title: string
  /** 짧은 설명(HTML: <p>, <b>, .fa-ex 예문 블록) */
  html: string
  /** 함께 펼쳐 볼 문법 강의 노트 번호(grammar.json articles 인덱스) */
  articles?: number[]
  modes: QuizMode[]
}

const ex = (z: string, k: string) => `<div class="fa-ex"><div class="z">${z}</div><div class="k">${k}</div></div>`

export const CONCEPT_UNITS: Record<string, ConceptUnit> = {
  components: {
    id: 'components',
    title: '문장성분과 어순',
    html:
      '<p>중국어는 조사 대신 <b>어순</b>으로 문법 관계를 나타내요. 기본 틀은 <b>(관형어)주어 + 부사어 + 서술어 + 보어 + (관형어)목적어</b>예요. 시간·장소·부사·전치사구는 모두 서술어 <b>앞</b>(부사어 자리)에 와요.</p>' +
      ex('我<b>昨天在图书馆</b>看了两个小时书。', '나는 어제 도서관에서 두 시간 동안 책을 봤다. — 시간·장소는 동사 앞'),
    articles: [0, 1, 2, 3, 4, 5, 6, 7],
    modes: ['build', 'order'],
  },
  ba: {
    id: 'ba',
    title: '把자문 (처치문)',
    html:
      '<p><b>주어 + 把 + 목적어 + 동사 + 기타 성분</b>. 목적어를 어떻게 "처리"했는지 말할 때 써요. 동사 뒤에는 반드시 了·결과보어·방향보어 같은 <b>기타 성분</b>이 붙고, 목적어는 듣는 사람도 아는 <b>특정한 것</b>이어야 해요. 부정사(没·不)와 조동사(要·能)는 <b>把 앞</b>에 와요.</p>' +
      ex('我<b>把</b>作业写<b>完</b>了。', '나는 숙제를 다 했다.') +
      ex('他<b>没把</b>门关上。', '그는 문을 닫지 않았다. — 没는 把 앞'),
    modes: ['ba'],
  },
  bei: {
    id: 'bei',
    title: '被자문 (피동문)',
    html:
      '<p><b>주어(당하는 쪽) + 被(+ 행위자) + 동사 + 기타 성분</b>. 주로 좋지 않은 일을 당했을 때 써요. 행위자는 생략할 수 있고, 把자문처럼 동사 뒤에 기타 성분이 필요해요. 부정사·조동사는 <b>被 앞</b>.</p>' +
      ex('我的自行车<b>被</b>偷了。', '내 자전거를 도둑맞았다.') +
      ex('杯子<b>没被</b>他打破。', '컵은 그에게 깨지지 않았다.'),
    modes: ['bei'],
  },
  buyu: {
    id: 'buyu',
    title: '동량·시량보어의 위치',
    html:
      '<p>동작의 <b>횟수(동량)</b>·<b>지속 시간(시량)</b>은 동사 <b>뒤</b>에 와요. 목적어가 <b>대명사</b>면 「동사 + 대명사 + 횟수」, <b>일반 명사</b>면 「동사 + 횟수 + 명사」 순서예요. 시량보어는 「동사 + 了 + 기간 + 명사」 또는 동사를 한 번 더 써서 「동사 + 명사 + 동사 + 了 + 기간」.</p>' +
      ex('我见过<b>他一次</b>。 / 我看过<b>一次</b>这部电影。', '나는 그를 한 번 본 적 있다. / 이 영화를 한 번 봤다.') +
      ex('我学了<b>三年</b>汉语。 = 我学汉语学了<b>三年</b>。', '나는 중국어를 3년 배웠다.'),
    articles: [6],
    modes: ['buyu'],
  },
  complements: {
    id: 'complements',
    title: '여섯 가지 보어 (결과·방향·가능·정도·상태·수량)',
    html:
      '<p>보어는 서술어 <b>뒤</b>에서 결과·방향·가능·정도·상태·수량을 보충해요. 결과보어 부정은 <b>没</b>(没听懂), 가능보어는 <b>得/不</b>를 동사와 보어 사이에(听不懂, ×听得不懂), 정도보어는 很과 함께 쓰지 않고(×很好极了), 상태보어는 목적어가 있으면 동사를 한 번 더(说汉语说得很流利).</p>' +
      ex('我<b>听懂</b>了。 / 他走<b>进</b>教室<b>来</b>了。', '알아들었다(결과) / 교실로 걸어 들어왔다(방향)') +
      ex('我<b>看不清楚</b>。 / 今天热<b>死了</b>。', '잘 안 보인다(가능) / 오늘 더워 죽겠다(정도)') +
      ex('他跑<b>得很快</b>。 / 我去过<b>两次</b>。', '그는 빨리 달린다(상태) / 두 번 가 봤다(수량)'),
    articles: [6],
    modes: ['buyu6', 'buyu'],
  },
  liandong: {
    id: 'liandong',
    title: '연동문 (한 사람이 동작을 잇는 문장)',
    html:
      '<p>주어 하나가 동작 두 개를 <b>일어난 순서대로</b> 늘어놓아요. 한국어 연결어미(-러 가다, -를 타고, -면서, -고 나서)를 보고 관계를 정한 뒤 동사를 놓아요. 목적: <b>去/来+장소+할 일</b>(×买衣服去商场) · 수단: 坐·骑·用+명사+동사 · 방식: 동사1<b>着</b>+동사2 · 순서: 동사1<b>了</b>+就+동사2 · 有/没有+명사+동사. 목적 관계의 了·过는 <b>뒤 동사</b>에 붙어요.</p>' +
      ex('我<b>去</b>商场<b>买了</b>一件衣服。', '백화점에 가서 옷을 한 벌 샀다. (×去了商场买)') +
      ex('他<b>站着</b>吃早饭。 / 我下<b>了</b>班<b>就</b>回家。', '서서 아침을 먹는다 / 퇴근하고 바로 집에 간다') +
      ex('我<b>没有</b>钱<b>买</b>车。 / 他<b>坐着不动</b>。', '차를 살 돈이 없다 / 앉은 채 꼼짝하지 않는다'),
    modes: ['liandong'],
  },
  zhuwei: {
    id: 'zhuwei',
    title: '주술술어문 (주어 + [주어+술어])',
    html:
      '<p>술어 자리에 다시 <b>주어+술어</b>가 들어간 문장이에요. 한국어 "그는 <b>키가</b> 크다"처럼 "~은/는 ~이/가" 구조와 같아요. 전체(대주어)를 먼저, 부분(소주어)을 뒤에: <b>他个子很高</b>(×他很个子高 · ×个子他很高). 동작의 대상을 앞에 세우기도 해요: <b>这本书我看过</b>. 很·太·都·也·不·没 같은 부사는 <b>소주어 뒤, 소술어 앞</b>에 와요.</p>' +
      ex('他<b>个子</b>很高。 / 奶奶<b>身体</b>一直很好。', '그는 키가 크다 / 할머니는 건강이 줄곧 좋으시다') +
      ex('这本书我<b>没</b>看过。 / 这些菜我<b>都</b>不吃。', '이 책은 안 읽어 봤다 / 이 요리들은 다 안 먹는다') +
      ex('这件事我一点儿<b>也不</b>知道。', '이 일은 나는 조금도 모른다'),
    modes: ['zhuwei'],
  },
  jianyu: {
    id: 'jianyu',
    title: '겸어문 (让·叫·使·请·派·劝·鼓励·有)',
    html:
      '<p>앞 동사의 <b>목적어</b>가 동시에 뒤 동사의 <b>주어</b>가 되는 문장이에요. 순서는 <b>시키는 사람 → 하는 사람 → 할 일</b>: 老师<b>让</b>我们回答问题. 부정 <b>不/没</b>는 첫 동사(让·请·派…) 앞에 둬요: 妈妈<b>不让</b>我玩手机. 사물이 주어일 땐 <b>使/让</b>: 这个消息<b>使</b>我很高兴. <b>有</b> 겸어문은 有+사람+그 사람의 설명: 我有一个朋友会说四种语言.</p>' +
      ex('老师<b>让</b>我们回答问题。 / 我<b>请</b>朋友吃饭。', '선생님은 우리에게 답하게 하셨다 / 나는 친구에게 밥을 산다') +
      ex('公司<b>派</b>他去上海工作。 / 朋友们<b>劝</b>他别放弃。', '회사는 그를 상하이로 보내 일하게 했다 / 친구들은 그에게 포기하지 말라고 권했다') +
      ex('门口<b>有</b>一个人在等你。', '문 앞에 너를 기다리는 사람이 있다'),
    modes: ['jianyu'],
  },
  liang: {
    id: 'liang',
    title: '양사와 수량 표현',
    html:
      '<p>숫자와 명사 사이에는 <b>양사</b>가 꼭 들어가요: 一<b>本</b>书, 一<b>件</b>衣服, 一<b>条</b>河, 一<b>张</b>纸. 어림수는 <b>多</b>(十多个人: 열 몇 명), <b>来</b>(三十来岁: 서른 살 안팎), <b>左右</b>(一个小时左右: 한 시간쯤)로 나타내고, 大约와 左右를 같이 쓰면 의미가 겹쳐 틀린 문장이 돼요.</p>' +
      ex('教室里有<b>二十多</b>个学生。', '교실에 학생이 스무 명 남짓 있다.'),
    modes: ['liang', 'qpass', 'gaishu', 'qtrans'],
  },
  pandan: {
    id: 'pandan',
    title: '판단문 (是·不是·就是·倒是)',
    html:
      '<p>「A <b>是</b> B」는 A가 무엇인지 판단해요. 부정은 <b>不是</b>(没是 ✗). <b>就是</b>는 "바로 ~이다"로 강조하고, <b>倒是</b>는 "~이긴 한데"처럼 예상과 다른 점을 말할 때 써요. 형용사 서술어 앞에는 是를 쓰지 않아요.</p>' +
      ex('他<b>就是</b>我们的新老师。', '그가 바로 우리 새 선생님이다.') + ex('这件衣服好看<b>倒是</b>好看，就是太贵了。', '이 옷이 예쁘긴 예쁜데, 너무 비싸다.'),
    modes: ['pandan'],
  },
  cunxian: {
    id: 'cunxian',
    title: '존현문 (존재·출현·소실)',
    html:
      '<p><b>장소 + 동사 + 着/了 + 수량 + 명사</b>. 어떤 곳에 무엇이 있거나(존재) 나타나거나(출현) 사라졌음(소실)을 말해요. 문장 앞은 장소(在를 붙이지 않음), 뒤에 오는 사람·사물은 <b>불특정</b>(수량사)이에요.</p>' +
      ex('桌子上放<b>着</b>一本书。', '책상 위에 책 한 권이 놓여 있다.') + ex('前面走来了<b>一个人</b>。', '앞에서 한 사람이 걸어왔다.'),
    modes: ['cunxian'],
  },
  yiwen: {
    id: 'yiwen',
    title: '의문문 (吗·의문사·到底·难道)',
    html:
      '<p>의문사(谁·什么·哪儿·为什么)가 있으면 <b>吗를 붙이지 않아요</b> — 你去哪儿吗? ✗. <b>到底</b>는 의문사·정반의문문과 함께 "도대체", <b>难道…吗</b>는 반어(설마 ~란 말인가), 선택은 <b>还是</b>, 서면어로 "~인지 아닌지"는 <b>是否</b>.</p>' +
      ex('你<b>到底</b>去不去？', '너 도대체 갈 거야 말 거야?') + ex('<b>难道</b>你不知道<b>吗</b>？', '설마 너 모른단 말이야?'),
    modes: ['yiwen'],
  },
  xingrong: {
    id: 'xingrong',
    title: '형용사 술어문',
    html:
      '<p>형용사가 서술어일 때 <b>是를 쓰지 않고</b> 보통 很 같은 정도부사를 붙여요(她是漂亮 ✗ → 她很漂亮). 대상은 「<b>对 + 대상 + 형용사</b>」로 앞에 놓아요.</p>' +
      ex('他<b>对</b>我很好。', '그는 나에게 잘해 준다.'),
    modes: ['xingrong'],
  },
  chongdie: {
    id: 'chongdie',
    title: '동사·형용사 중첩',
    html:
      '<p>동사 중첩(<b>看看, 休息休息</b>)은 "좀 ~해 보다"처럼 가볍게 말할 때, 형용사 중첩(<b>高高兴兴, 干干净净</b>)은 정도를 생생하게 강조할 때 써요. 중첩한 형용사 앞에는 <b>很을 붙이지 않아요</b>.</p>' +
      ex('你<b>尝尝</b>这个菜。', '이 음식 좀 맛봐.') + ex('孩子们<b>高高兴兴</b>地回家了。', '아이들이 신나게 집에 돌아갔다.'),
    modes: ['chongdie'],
  },
  lihe: {
    id: 'lihe',
    title: '이합동사 (见面·帮忙·生气)',
    html:
      '<p>见面·帮忙·生气·睡觉는 이미 「동사+목적어」 구조라 <b>뒤에 목적어를 또 붙일 수 없어요</b>(见面他 ✗ → 跟他见面). 了·수량·대상은 두 글자 <b>사이</b>에 넣어요.</p>' +
      ex('我们见了<b>一次</b>面。', '우리는 한 번 만났다.') + ex('他帮了<b>我一个</b>忙。', '그는 나를 한 번 도와줬다.'),
    modes: ['lihe'],
  },
  bing: {
    id: 'bing',
    title: '오류 문장 판별 (病句)',
    html:
      '<p>틀린 문장은 대개 몇 가지 유형이에요: ① 성분이 <b>빠지거나 남음</b>(주어·목적어 누락, 是 남용) ② <b>어순</b>(부사어가 동사 뒤로) ③ <b>호응</b>(주어–서술어, 동사–목적어가 안 맞음) ④ <b>의미 중복</b>(大约…左右, 凡是…都 누락). 문장을 주어·서술어·목적어 뼈대로 줄여서 확인해 보세요.</p>' +
      ex('大约有一百人<b>左右</b>。 ✗ → 大约有一百人。', '의미 중복: 大约와 左右는 함께 쓰지 않는다'),
    articles: [0, 7],
    modes: ['bing'],
  },
  vocab: {
    id: 'vocab',
    title: '어휘 선택 · 빈칸 채우기',
    html:
      '<p>보기 단어들의 <b>품사</b>(동사/명사/형용사/부사)를 먼저 나누고, 빈칸 앞뒤와의 <b>호응</b>(提高+水平, 解决+问题, 养成+习惯)을 따져요. 뜻이 비슷한 단어는 문맥의 <b>어감</b>(긍정·부정, 서면·구어)으로 고르면 돼요.</p>' +
      ex('我们要努力<b>提高</b>汉语水平。', '提高 + 水平은 짝이 되는 호응'),
    modes: ['fill', 'cloze'],
  },
  readstrat: {
    id: 'readstrat',
    title: '독해 전략',
    html:
      '<p>지문보다 <b>질문을 먼저</b> 읽고 무엇을 찾을지 정해요. 지문의 첫 문장과 마지막 문장, 但是·所以·其实 뒤에 핵심이 오는 경우가 많아요. "与内容一致的是"는 지문에 <b>그대로</b> 근거가 있는 보기만 고르세요.</p>',
    modes: ['read', 'qpass'],
  },
  listen: {
    id: 'listen',
    title: '듣기 전략',
    html:
      '<p>듣기 전에 <b>보기를 먼저 훑어서</b> 무엇이 나올지(장소·시간·사람·태도) 예상해요. 마지막 문장이나 但是·其实 뒤의 말에 답이 있는 경우가 많아요. 예제에서는 대본을 보면서 들어 보고, 확인 문제는 소리만 듣고 풀어 보세요.</p>',
    modes: ['listen'],
  },
}

export const AREA_UNITS: Record<ConceptArea, string[]> = {
  listening: ['listen'],
  reading: ['readstrat', 'vocab', 'bing', 'components', 'liang', 'pandan', 'cunxian', 'yiwen'],
  writing: ['components', 'liandong', 'zhuwei', 'jianyu', 'complements', 'ba', 'bei', 'buyu', 'lihe', 'chongdie', 'xingrong', 'liang'],
}

function shuffle<T>(a: T[]): T[] {
  const r = [...a]
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[r[i], r[j]] = [r[j], r[i]]
  }
  return r
}

/** 단원 유형에서 급수가 가까운 문항 n개(같은 지문은 하나, exclude 제외) */
export function pickConceptItems(bank: QuestionBank, modes: QuizMode[], level: number, n: number, exclude: string[] = []): QuizItem[] {
  const ex = new Set(exclude)
  const pool: { mode: QuizMode; q: Question }[] = []
  modes.forEach((m) => (bank[m] || []).forEach((q) => isAllowedQuestion(q) && !ex.has(q.id) && q.o?.length && pool.push({ mode: m, q })))
  const ranked = shuffle(pool).sort((a, b) => Math.abs((a.q.lv ?? level) - level) - Math.abs((b.q.lv ?? level) - level))
  const seen = new Set<string>()
  const out: QuizItem[] = []
  for (const { mode, q } of ranked) {
    if (out.length >= n) break
    if (q.passage) {
      if (seen.has(q.passage)) continue
      seen.add(q.passage)
    }
    out.push({ id: q.id, mode, q: q.q, o: q.o, a: q.a, e: q.e, lv: q.lv, passage: q.passage, audio: q.audio })
  }
  return out
}
