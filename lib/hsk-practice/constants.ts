// HSK 대비 사이트(hskpractice100)에서 옮긴 고정 메타데이터 — 분류 이름·테마 색·안내 문구.
// 큰 데이터(단어·문제·신조어·성어)는 public/hsk-practice-data/*.json 에 있고 data.ts 가 불러온다.
import type { QuizMode, TrendItem } from './types'

export const TCAT_LABEL: Record<string, string> = {"year": "시사·이슈", "mind": "마음·태도", "work": "직장·돈", "life": "소비·라이프", "rel": "관계·연애", "net": "밈·유행어", "abbr": "채팅약어", "drama": "드라마·영화", "sns": "숏폼·SNS"}

export interface CardTheme { e: string; c1: string; c2: string }

/** 신조어 소분류별 테마(그라데이션 + 모티프 이모지) */
export const TTHEME: Record<string, CardTheme> = {"year": {"e": "📰", "c1": "#4c6ef5", "c2": "#8fa8ff"}, "mind": {"e": "🧘", "c1": "#7a5cf0", "c2": "#b9a4ff"}, "work": {"e": "💼", "c1": "#d9863a", "c2": "#f2c98a"}, "life": {"e": "🛍️", "c1": "#e0608a", "c2": "#ffb0c6"}, "rel": {"e": "💬", "c1": "#2fa39a", "c2": "#8ed8d1"}, "net": {"e": "🔥", "c1": "#ec6440", "c2": "#ffab8c"}, "abbr": {"e": "⌨️", "c1": "#5486e0", "c2": "#a7c4ff"}, "drama": {"e": "🎬", "c1": "#a8415a", "c2": "#e8a9b8"}, "sns": {"e": "📲", "c1": "#1f9dab", "c2": "#8fe0e8"}}
export const DRAMA_THEME: Record<string, CardTheme> = {"甄嬛传": {"c1": "#8a2f2f", "c2": "#e8c78a", "e": "👑"}, "延禧攻略": {"c1": "#8a2f2f", "c2": "#e8c78a", "e": "👑"}, "还珠格格": {"c1": "#8a2f2f", "c2": "#e8c78a", "e": "👑"}, "苍兰诀": {"c1": "#6a3fa0", "c2": "#c9a8f2", "e": "🌸"}, "永夜星河": {"c1": "#6a3fa0", "c2": "#c9a8f2", "e": "🌸"}, "唐朝诡事录2": {"c1": "#3f6a52", "c2": "#b8d9a8", "e": "⚔️"}, "武林外传": {"c1": "#3f6a52", "c2": "#b8d9a8", "e": "⚔️"}, "三十而已": {"c1": "#c15a6b", "c2": "#f7c0c8", "e": "💐"}, "玫瑰的故事": {"c1": "#c15a6b", "c2": "#f7c0c8", "e": "💐"}, "我的阿勒泰": {"c1": "#c15a6b", "c2": "#f7c0c8", "e": "💐"}, "狂飙": {"c1": "#2b2b33", "c2": "#c94f4f", "e": "🔪"}, "边水往事": {"c1": "#2b2b33", "c2": "#c94f4f", "e": "🔪"}, "消失的她": {"c1": "#2b2b33", "c2": "#c94f4f", "e": "🔪"}, "繁花": {"c1": "#8a5a2f", "c2": "#e8b96a", "e": "🌆"}, "情深深雨蒙蒙": {"c1": "#8a5a2f", "c2": "#e8b96a", "e": "🌆"}, "好东西": {"c1": "#d9863a", "c2": "#ffd98a", "e": "🎭"}, "抓娃娃": {"c1": "#d9863a", "c2": "#ffd98a", "e": "🎭"}, "马大帅": {"c1": "#d9863a", "c2": "#ffd98a", "e": "🎭"}, "三体": {"c1": "#1b2a5e", "c2": "#5c7cd9", "e": "🌌"}, "漫长的季节": {"c1": "#3d4a5c", "c2": "#9fb0c2", "e": "🎬"}, "隐秘的角落": {"c1": "#3d4a5c", "c2": "#9fb0c2", "e": "🎬"}, "人民的名义": {"c1": "#3d4a5c", "c2": "#9fb0c2", "e": "🎬"}, "都挺好": {"c1": "#3d4a5c", "c2": "#9fb0c2", "e": "🎬"}, "士兵突击": {"c1": "#5a5f3a", "c2": "#b8bf8a", "e": "🎖️"}, "如果奔跑是我的人生": {"c1": "#b0566a", "c2": "#f2b8c4", "e": "🌷"}}
const TCAT_EXIST: Record<string, string> = {"内卷": "mind", "躺平": "mind", "摆烂": "mind", "emo": "mind", "破防": "mind", "内耗": "mind", "社恐": "mind", "社牛": "mind", "凡尔赛": "mind", "打工人": "work", "摸鱼": "work", "搞钱": "work", "班味": "work", "特种兵": "life", "搭子": "rel", "情绪价值": "rel", "上头": "net", "拿捏": "net", "天花板": "net", "破圈": "net", "显眼包": "net", "主打": "net", "city不city": "net", "泰裤辣": "net", "那咋了": "net", "yyds": "abbr"}
export function catOf(t: Pick<TrendItem, 'h' | 'cat'>): string {
  return t.cat || TCAT_EXIST[t.h] || 'net'
}
export const TCATS: [string, string][] = [["all", "전체"], ["year", "시사·이슈"], ["mind", "마음·태도"], ["work", "직장·돈"], ["life", "소비·라이프"], ["rel", "관계·연애"], ["net", "밈·유행어"], ["abbr", "채팅약어"], ["drama", "드라마·영화"], ["sns", "숏폼·SNS"]]

export const IDIOM_CATS: [string, string][] = [["study", "학업·전공·루틴"], ["work", "알바·커리어 멘탈"], ["health", "헬스·자기관리·소비"], ["react", "리액션·감정표현"], ["rel", "인간관계·연애·소통"]]
export const IDIOM_LABEL: Record<string, string> = Object.fromEntries(IDIOM_CATS)
export const IDIOM_THEME: Record<string, CardTheme> = {"study": {"e": "📚", "c1": "#3f6fc0", "c2": "#9db8ea"}, "work": {"e": "💼", "c1": "#d9863a", "c2": "#f2c98a"}, "health": {"e": "🏋️", "c1": "#2f9c82", "c2": "#95d9c4"}, "react": {"e": "😲", "c1": "#c1442f", "c2": "#f2a68f"}, "rel": {"e": "💐", "c1": "#a8415a", "c2": "#e8a9b8"}}

/** 신조어 카드뉴스(샤오홍슈 스타일) 문구 */
export const XHS_HOOKS: string[] = ["이거 모르면 요즘 중국어 대화 못 따라감 🙋‍♀️", "중국 친구가 이 말 쓰면 바로 캐치하기 ✋", "요즘 중국 SNS 스크롤하면 무조건 뜨는 표현 📱", "모르고 넘어가면 진짜 손해인 표현 💦", "중국어 좀 한다는 사람들은 다 아는 말 ⭐", "실전 회화 감성 챙기려면 필수 📌", "이 한마디로 원어민 텐션 확 올라감 🔥", "정주행하다 보면 계속 나오는 요즘 말 🎬", "저장 필수, 오늘의 중국어 한마디 📎", "이거 하나로 현지인 텐션 따라잡기 ✨"]
export const XHS_CTX: Record<string, string[]> = {"year": ["요즘 중국 뉴스나 SNS 타임라인에서 사회 현상을 이야기할 때 자주 언급되는 표현이에요.", "시사 이슈를 다루는 영상이나 게시글 제목에 자주 등장해서, 알아두면 헤드라인만 봐도 맥락이 잡혀요."], "mind": ["감정이나 삶의 태도를 표현할 때 쓰는 말로, 친구와의 대화나 SNS 상태 메시지에 자주 등장해요.", "요즘 세대의 마음가짐을 드러내는 표현이라, 자기소개나 일상 대화에서 편하게 쓸 수 있어요."], "work": ["회사 생활의 애환을 이야기할 때 자주 쓰이는 표현으로, 동료끼리 하소연할 때 딱이에요.", "출퇴근길 브이로그나 직장인 커뮤니티 글에서 흔히 볼 수 있는 표현이에요."], "life": ["소비 습관이나 라이프스타일을 이야기할 때 쓰는 말로, 쇼핑·소비 관련 콘텐츠에 자주 나와요.", "일상 속 소소한 즐거움이나 고민을 나눌 때 자연스럽게 쓸 수 있는 표현이에요."], "rel": ["친구·연인 관계를 이야기할 때 쓰는 표현으로, 연애 상담 콘텐츠에서 자주 들을 수 있어요.", "관계에 대한 감정을 가볍게 표현할 때 쓰기 좋은 말이에요."], "net": ["중국 인터넷 밈에서 출발한 표현으로, 댓글창이나 커뮤니티 게시글에서 자주 보여요.", "짧고 임팩트 있는 표현이라 SNS 캡션이나 리액션 댓글에 딱 맞아요."], "abbr": ["채팅할 때 빠르게 타이핑하려고 줄여 쓰는 말로, 문자·메신저 대화에서 자주 보여요.", "알파벳이나 숫자로 줄여 쓴 채팅 은어라, 모르면 대화 흐름을 놓치기 쉬워요."], "drama": ["드라마 속 명대사에서 나온 표현으로, 팬들 사이에서 밈처럼 퍼졌어요.", "해당 작품을 안 봤어도 이 대사만은 다들 아는, 그 정도로 유명한 표현이에요."], "sns": ["숏폼 영상이나 라이브 방송에서 자주 쓰이는 말로, 자막이나 댓글에 흔히 등장해요.", "요즘 숏폼 콘텐츠 트렌드를 보여주는 표현이라, 영상 제목에도 자주 쓰여요."]}
export function xhsContext(c: string, idx: number): string {
  const arr = XHS_CTX[c] || XHS_CTX.net
  return arr[idx % arr.length]
}
export function xhsHashtags(t: Pick<TrendItem, 'h'>, label: string): string[] {
  const base = ['중국어신조어', '요즘중국어', '중국어공부']
  const catTag = String(label).replace(/[·\s]/g, '')
  return [...new Set([...base, catTag])].map((s) => `#${s}`).concat(`#${t.h}`)
}

/** 신조어 카드 그림 — 내용 키워드로 이모지를 고른다(원본 exPic). */
const PIC_RULES: [RegExp, string[]][] = [
    [/机器人|robot|로봇/,["🤖"]],
    [/deepseek|\bai\b|인공지능|大模型|모델/,["🧠"]],
    [/咖啡|coffee|拿铁|라떼|아메리카노/,["☕"]],
    [/牛肉面|米饭|吃饭|点菜|餐厅|外卖|食堂|먹어|맛집|식당|밥|우육면|배달/,["🍜"]],
    [/喝一杯|干杯|啤酒|白酒|敬自己|한 잔|건배|맥주|소주|술/,["🍻"]],
    [/搭子|朋友|闺蜜|哥们|친구|동료|짝꿍|동행/,["🧑‍🤝‍🧑"]],
    [/恋爱|喜欢你|表白|分手|谈恋|연애|사랑|고백|커플|헤어/,["💕"]],
    [/加班|上班|下班|工位|老板|同事|직장|야근|출근|회사|퇴근|상사/,["💼"]],
    [/工资|搞钱|存钱|理财|涨价|월급|용돈|돈|재테크|저축/,["💰"]],
    [/内卷|竞争|卷王|卷/,["🌀"]],
    [/躺平|摆烂|摸鱼|休息|눕|드러눕|늘어|땡땡이|쉬고/,["🛋️"]],
    [/社恐|紧张|不敢|尴尬|불안|긴장|낯가|쭈뼛/,["😰"]],
    [/社牛|牛马|老黄牛|소처럼|말처럼/,["🐮"]],
    [/旅游|旅行|爬山|出行|特种兵|打卡|여행|등산|배낭|관광/,["🎒"]],
    [/手机|\bapp\b|应用|刷视频|直播|上网|폰|앱|온라인|라이브|영상/,["📱"]],
    [/网购|购物|下单|剁手|买买|쇼핑|소비|지름|질렀/,["🛍️"]],
    [/小猫|猫咪|撸猫|고양이|냥이|강아지/,["🐱"]],
    [/难过|emo|想哭|眼泪|우울|눈물|슬퍼|힘들/,["😢"]],
    [/笑死|好笑|搞笑|蚌埠|xswl|웃겨|빵 터|웃음/,["😂"]],
    [/健身|减肥|运动|跑步|헬스|운동|다이어트|런닝/,["🏋️"]],
    [/考试|复习|学习|背单词|시험|공부|벼락치기|암기/,["📚"]],
    [/买房|租房|房价|房东|집값|자취|월세|전세/,["🏠"]],
    [/开车|自驾|堵车|드라이브|운전|차 막/,["🚗"]],
    [/神|yyds|封神|최고|대박|甲级|甲/,["🎉","👍"]],
    [/游戏|打游戏|上分|게임|겜/,["🎮"]],
    [/礼物|送你|선물/,["🎁"]],
    [/演唱会|明星|偶像|饭圈|아이돌|콘서트|덕질|팬/,["🎤"]],
    [/中奖|运气|泼天|행운|당첨|로또/,["🍀"]],
    [/结婚|婚礼|结个婚|결혼|웨딩/,["💍"]]
  ]
export function exPic(t: TrendItem): string[] {
  const s = (
    t.h + ' ' + (t.k || '') + ' ' + (t.note || '') + ' ' +
    (t.ex ? t.ex.z + t.ex.k : '') + ' ' + (t.d ? t.d.map((x) => x.z + x.k).join('') : '')
  ).toLowerCase()
  for (const [re, em] of PIC_RULES) if (re.test(s)) return em
  const th = TTHEME[catOf(t)]
  return th ? [th.e] : ['✨']
}

/* ── 문제 유형 ── */
export interface ModeInfo { mode: QuizMode; k: string; zh: string; ko: string }

/**
 * 유형 묶음. 수업 과제로 새 묶음을 추가할 때는 addedAt(추가한 날, YYYY-MM-DD)과 tag 를 적어 두면
 * 문제 탭 맨 위 '수업 과제로 추가된 문제'에 최신순으로 보인다 — 추가한 날부터 그 주 일요일까지.
 */
export interface ModeGroup {
  label: string
  desc?: string
  modes: ModeInfo[]
  addedAt?: string
  /** 과제 마감일(YYYY-MM-DD, 한국 시간 그날 밤까지). 없으면 addedAt 이 든 주의 일요일까지 */
  dueAt?: string
  /** 마감 시각(ISO, 예 '2026-12-14T14:00:00+09:00'). 있으면 dueAt 의 '그날 밤까지' 대신 이 시각까지 */
  until?: string
  tag?: string
  /** 자율 연습용 묶음 — 수업 과제가 아니라서 '수업 과제' 칸·제출 현황·교수님께 보내기에 들어가지 않는다. addedAt~dueAt 동안 문제 탭 위쪽에 따로 띄운다 */
  practice?: boolean
}

export const MODE_GROUPS: ModeGroup[] = [
  {
    label: '기본 유형',
    modes: [
      { mode: 'listen', k: '听', zh: '听力理解', ko: '듣기 이해' },
      { mode: 'read', k: '读', zh: '阅读理解', ko: '독해 이해' },
      { mode: 'fill', k: '词', zh: '词语选择', ko: '어휘 선택' },
      { mode: 'cloze', k: '选', zh: '选词填空', ko: '선택 빈칸 채우기' },
      { mode: 'bing', k: '病', zh: '病句判断', ko: '오류 문장 판별' },
      { mode: 'order', k: '排', zh: '排序题', ko: '문장 순서 배열' },
      { mode: 'build', k: '完', zh: '完成句子', ko: '어순 배열(문장 완성)' },
    ],
  },
  {
    label: '数量表达 · 수량표현 특화',
    desc: '양사 호응 · 어림수(多·来·左右) · 동량/시량보어 위치 · 한→중 번역까지, 번역작문 수업의 수량표현 유형을 문제로 만들었어요.',
    modes: [
      { mode: 'liang', k: '量', zh: '量词搭配', ko: '양사 호응 고르기' },
      { mode: 'qpass', k: '填', zh: '量词短文填空', ko: '지문 빈칸 (수량)' },
      { mode: 'gaishu', k: '数', zh: '概数与读数', ko: '어림수·숫자 읽기' },
      { mode: 'buyu', k: '补', zh: '动量·时量补语', ko: '동량·시량보어 어순' },
      { mode: 'qtrans', k: '译', zh: '数量表达翻译', ko: '한→중 수량 표현 번역' },
    ],
  },
  {
    label: '判断句·存现句 · 판단문·존현문 특화',
    desc: "是·不是·就是·倒是 같은 판단 표현과, '장소+동사+수량+명사' 어순의 존재·출현·소실 문형을 HSK 4·5급 수준으로 연습해요.",
    modes: [
      { mode: 'pandan', k: '判', zh: '判断句', ko: '판단문 (是·不是·就是 등)' },
      { mode: 'cunxian', k: '存', zh: '存现句', ko: '존현문 (존재·출현·소실)' },
    ],
  },
  {
    label: '疑问·形容词·离合词 · 의문문·형용사·이합동사 특화',
    desc: '의문 표지 중복(为什么~吗)·정반의문문의 很·对+대상 어순·형용사/동사 중첩·이합동사 목적어와 수량 위치까지, HSK 4·5급 단골 오답 함정을 연습해요.',
    modes: [
      { mode: 'yiwen', k: '问', zh: '疑问句', ko: '의문문 (到底·难道·是否·还是)' },
      { mode: 'xingrong', k: '形', zh: '形容词谓语句', ko: '형용사 술어문 (对+대상)' },
      { mode: 'chongdie', k: '叠', zh: '重叠', ko: '동사·형용사 중첩' },
      { mode: 'lihe', k: '离', zh: '离合词', ko: '이합동사 (见面·帮忙·生气)' },
      { mode: 'bei', k: '被', zh: '被字句', ko: '被자문 (피동문)' },
      { mode: 'ba', k: '把', zh: '把字句', ko: '把자문 (처치문)' },
    ],
  },
  {
    label: '补语 · 여섯 가지 보어',
    addedAt: '2026-11-12',
    tag: '수업 과제',
    desc: 'HSK 5급 · 결과·방향·가능·정도·상태·수량보어를 고르게 섞었어요. 보기 고르기뿐 아니라 O/X 판단, 직접 쓰기, 낱말 배열 문제도 나와요. 해설 앞 [ ]에 어떤 보어인지 적혀 있어요.',
    modes: [{ mode: 'buyu6', k: '补', zh: '补语综合', ko: 'HSK 5급 · 보어 종합 (선택·OX·쓰기·배열)' }],
  },
  {
    label: '连动句 · 연동문',
    addedAt: '2026-11-20',
    dueAt: '2026-11-29',
    tag: '수업 과제',
    desc: 'HSK 5급 실전형 36문항 · 독해 지문 6편(내용 파악·내용과 맞지 않는 것) 15, 书写 완성하기 6, 选词填空 6, 有语病 판별 6, 한→중 번역 고르기 3. 목적(开会来讨论)·수단(凭·靠·通过·利用)·방식(着)·순서(了…就)·有/没有·了·过 위치를 다뤄요. 해설 앞 [ ]에 관계가 적혀 있어요.',
    modes: [{ mode: 'liandong', k: '连', zh: '连动句', ko: 'HSK 5급 실전형 · 연동문 (독해 지문·완성하기·有语病)' }],
  },
  {
    label: '主谓谓语句 · 주술술어문',
    addedAt: '2026-11-30',
    dueAt: '2026-12-06',
    tag: '수업 과제',
    desc: 'HSK 5급 42 · 6급 40문항 · 13주차 수업 유형 그대로: 소주어 고르기 · 지문 빈칸 · 어순 배열 · 틀린 문장 고치기 · 한→중 번역("~은/는 ~이/가") · 인물 소개 독해 · 알맞은 자리 고르기 · 주술술어문으로 바꿔 쓰기(대상 앞으로·一个也·谁·대주어 하나로·把 없이). 위에서 급수를 고르면 그 급수만 나와요.',
    modes: [{ mode: 'zhuwei', k: '主', zh: '主谓谓语句', ko: 'HSK 5·6급 · 주술술어문 (수업 유형 8가지)' }],
  },
  {
    label: '兼语句 · 겸어문',
    addedAt: '2026-12-07',
    dueAt: '2026-12-13',
    tag: '수업 과제',
    desc: 'HSK 5급 · 14주차 수업 유형 그대로 33문항 + 보충 문제 38문항(바꿔 쓰기 20 · 괄호 채우기 10 · 짧은 글 독해 8): 독해(이야기 읽고 누가 누구에게 무엇을 시켰는지 5문항) · 괄호 채우기 9 · 어순 배열 8 · 겸어문으로 바꿔 쓰기 5 · 한→중 번역 5 · 틀린 문장 고치기. 让·叫·使·请·派·劝·鼓励·有 겸어문: 시키는 사람 → 하는 사람 → 할 일.',
    modes: [{ mode: 'jianyu', k: '兼', zh: '兼语句', ko: 'HSK 5급 · 겸어문 (수업 유형 + 보충)' }],
  },
  {
    label: '期末考试 · 기말고사 연습 (중국어번역작문 9~14주차)',
    addedAt: '2026-12-06',
    dueAt: '2026-12-14',
    until: '2026-12-14T14:00:00+09:00',
    practice: true,
    desc: '과제가 아니라 혼자 연습하는 문제예요(교수님께 제출되지 않아요). 15주차 기말고사 범위 — 了·着·过 / 把·被 / 보어 / 연동문 / 주술술어문 / 겸어문 여섯 단원, 네 가지 유형 131문항: 一 틀린 문장 고치기(밑줄 부분만 고쳐 쓰기) · 二 문장 완성하기(덩어리 배열) · 三 문장 바꿔 쓰기(괄호 안의 방법대로) · 四 한중번역(제시어 모두 넣기).',
    modes: [{ mode: 'final', k: '考', zh: '期末考试', ko: '기말고사 대비 · 6단원 × 4유형 (고치기·완성·바꿔 쓰기·한중번역)' }],
  },
]

/** 과제 표시 기한 — 추가한 주의 일요일 밤(한국 시간)까지. 일요일에 추가하면 그다음 일요일. */
export function featuredUntil(g: ModeGroup): Date | null {
  if (g.until) return new Date(g.until)
  if (g.dueAt) return new Date(`${g.dueAt}T23:59:59+09:00`)
  if (!g.addedAt) return null
  const d = new Date(`${g.addedAt}T00:00:00+09:00`)
  const dow = new Date(d.getTime() + 9 * 3600000).getUTCDay() // 한국 기준 요일(0=일)
  const add = (7 - dow) % 7 || 7
  return new Date(d.getTime() + add * 86400000 + 86400000 - 1000)
}
const inWindow = (g: ModeGroup, now: number) => {
  const u = featuredUntil(g)
  return !!u && now <= u.getTime()
}
const isFeatured = (g: ModeGroup, now: number) => !g.practice && inWindow(g, now)
const isPracticeNow = (g: ModeGroup, now: number) => !!g.practice && inWindow(g, now)
/** 지금 맨 위에 띄울 수업 과제 묶음(최신순) */
export function featuredGroups(now = Date.now()): ModeGroup[] {
  return MODE_GROUPS.filter((g) => isFeatured(g, now)).sort((x, y) => (y.addedAt! < x.addedAt! ? -1 : 1))
}
/** 지금 띄워 둔 자율 연습 묶음(과제 아님) — 수업 과제 아래에 따로 보인다 */
export function practiceGroups(now = Date.now()): ModeGroup[] {
  return MODE_GROUPS.filter((g) => isPracticeNow(g, now))
}
/** 나머지 묶음(원래 순서) — 기한이 지난 과제·연습 묶음도 여기로 내려온다 */
export function regularGroups(now = Date.now()): ModeGroup[] {
  return MODE_GROUPS.filter((g) => !isFeatured(g, now) && !isPracticeNow(g, now))
}
/** 과제·연습 묶음을 앞에 둔 전체 순서 — 체크 목록·문항 고르기·교수 배포 화면 */
export function orderedGroups(now = Date.now()): ModeGroup[] {
  return [...featuredGroups(now), ...practiceGroups(now), ...regularGroups(now)]
}
/** '11/16(월)까지' 같은 기한 표시 */
export function featuredLabel(g: ModeGroup): string {
  const u = featuredUntil(g)
  if (!u) return ''
  const k = new Date(u.getTime() + 9 * 3600000)
  return `${k.getUTCMonth() + 1}/${k.getUTCDate()}(${'일월화수목금토'[k.getUTCDay()]})까지`
}

/** 실전 모의고사에 섞는 유형 */
export const MOCK_MODES: QuizMode[] = ['listen', 'read', 'fill', 'cloze', 'bing', 'order', 'build']

/** 정답률 통계에 보여줄 유형 */
export const STAT_MODES: QuizMode[] = ['listen', 'read', 'fill', 'cloze', 'bing', 'liang', 'qpass', 'gaishu', 'buyu', 'qtrans', 'pandan', 'cunxian', 'yiwen', 'xingrong', 'chongdie', 'lihe', 'bei', 'ba', 'buyu6', 'liandong', 'zhuwei', 'jianyu', 'final']

export const QLABEL: Record<string, string> = {
  fill: '词语选择', cloze: '选词填空', bing: '病句判断', read: '阅读理解', listen: '听力理解', order: '排序题', build: '完成句子',
  liang: '양사 호응', qpass: '지문 빈칸(수량)', gaishu: '어림수·숫자 읽기', buyu: '수량보어(동량·시량)', qtrans: '수량 표현 번역',
  pandan: '판단문', cunxian: '존현문', yiwen: '의문문', xingrong: '형용사 술어문', chongdie: '중첩', lihe: '이합동사', bei: '被자문', ba: '把자문',
  buyu6: '보어 종합', liandong: '연동문', zhuwei: '주술술어문', jianyu: '겸어문', final: '기말고사 대비',
  wbmean: '단어장 · 뜻 맞추기', wbword: '단어장 · 단어 맞추기', wbfill: '단어장 · 빈칸/회화',
}

/** 급수가 정해진 유형(급수 선택과 관계없이 이 급수로 출제) */
export const MODE_FIXED_LEVEL: Partial<Record<string, '4' | '5' | '6'>> = { buyu6: '5', liandong: '5', jianyu: '5', final: '5' }

/** 종합 유형 안 세부 유형 이름 */
export const SUB_LABEL: Record<string, string> = {
  jieguo: '결과보어', quxiang: '방향보어', keneng: '가능보어', chengdu: '정도보어', qingtai: '상태보어', buyu: '수량보어',
  mudi: '목적', shouduan: '수단·도구', fangshi: '방식(着)', shunxu: '순서(了…就)', you: '有·没有', fouding: '긍정+부정', lepos: '了·过 위치', reading: '독해 지문',
  zhengti: '전체·부분', shoushi: '대상 앞세우기', dou: '범위(都·也)', fuci: '부사·부정 위치',
  xiaozhu: '소주어 고르기', kongge: '지문 빈칸', paixu: '어순 배열', gaicuo: '틀린 문장 고치기', fanyi: '한→중 번역', weizhi: '알맞은 자리', gaixie: '바꿔 쓰기',
  insert: '문장 넣기', blank: '빈칸별 고르기',
}

export const QLABEL_KO: Record<string, string> = {
  listen: '듣기 이해', read: '독해 이해', fill: '어휘 선택', cloze: '빈칸 채우기', bing: '오류 문장 판별', order: '문장 순서 배열', build: '어순 배열',
  liang: '양사 호응', qpass: '지문 빈칸(수량)', gaishu: '어림수·숫자 읽기', buyu: '수량보어(동량·시량)', qtrans: '수량 표현 번역',
  pandan: '판단문', cunxian: '존현문', yiwen: '의문문', xingrong: '형용사 술어문', chongdie: '중첩', lihe: '이합동사', bei: '被자문', ba: '把자문',
  buyu6: '보어 종합', liandong: '연동문', zhuwei: '주술술어문', jianyu: '겸어문', final: '기말고사 대비',
}

/** 급수별 배지를 보여주는 문법 특화 유형 */
export const LEVEL_BADGE_MODES: QuizMode[] = ['pandan', 'cunxian', 'yiwen', 'xingrong', 'chongdie', 'lihe', 'bei', 'ba', 'buyu6', 'liandong', 'zhuwei', 'jianyu']

/** 하루 학습량 선택지 */
export const NPD_OPTS = [15, 30, 45, 60] as const

/**
 * 기출 원문 문항(kind === 'exam')과 출처 표시가 없는 문항(kind === 'unmarked')을 출제할지.
 * errornote 원칙(docs/dashboard-features.md: "실제 기출 원문이 아니라 AI 생성 문제만")과
 * 저작권 검토 결과에 따라 운영자가 정한다. false 면 오리지널·수업 변형 문항만 나온다.
 */
export const INCLUDE_EXAM_ITEMS = true
