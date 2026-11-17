// 규칙 기반 문법 점검 (무료, AI 없음) — HSK 사이트용으로 조사해 둔 문법 규칙
// (문법 강의 노트 grammar.json · 개념 단원 concepts.ts · 病句 해설)을 정규식 규칙으로 옮겼다.
// 학습자가 자주 틀리는 어순·보어·이합동사·비교문·把/被자문 등을 찾아 '왜 틀렸는지 + 고치는 법'을 알려 준다.
// 규칙에 걸리지 않는 오류는 잡지 못하므로 결과는 '의심'으로 보여 준다.

export interface GrammarRule {
  id: string;
  /** 개념 단원(concepts.ts CONCEPT_UNITS 의 id) — '개념 다시 보기' 연결 */
  unit: string;
  title: string;
  re: RegExp;
  why: string;
  fix: string;
  /** error: 거의 확실한 오류 / tip: 자연스럽지 않을 수 있음 */
  level: "error" | "tip";
  /** 매치를 걸러내는 추가 조건(오탐 방지) */
  skip?: (m: RegExpExecArray, text: string) => boolean;
}

const PRON = "(?:我们|你们|他们|她们|我|你|他|她|它|大家|朋友|老师|同学|妈妈|爸爸|父母|男朋友|女朋友|同事)";
const NUM = "[一二两三四五六七八九十几半]+";
const DUR = "(?:年|个月|天|个小时|小时|分钟|个星期|星期|周)";
const ADJ = "(?:好|大|小|高|矮|多|少|快|慢|冷|热|忙|累|贵|便宜|漂亮|好看|聪明|热闹|安静|干净|方便|难|容易|重要|有意思|舒服|高兴|开心|远|近|长|短|胖|瘦|新|旧|甜|辣)";

export const GRAMMAR_RULES: GrammarRule[] = [
  {
    id: "bi-degree",
    unit: "xingrong",
    title: "比 비교문에 정도부사",
    re: new RegExp(`比[^，。！？,.!?]{1,8}?(很|非常|太|真|特别|十分)${ADJ}`, "g"),
    why: "比 비교문의 형용사 앞에는 很·非常·太 같은 정도부사를 쓰지 않아요.",
    fix: "更·还를 앞에 쓰거나 뒤에 多了·一点儿·得多를 붙여요. 예) 首尔比老家热闹多了。",
    level: "error",
  },
  {
    id: "yuelaiyue-degree",
    unit: "xingrong",
    title: "越来越 + 정도부사",
    re: /越来越(很|非常|太|真|特别|十分)/g,
    why: "越来越 자체가 '점점 더'라서 很·非常을 겹쳐 쓰지 않아요.",
    fix: "越来越 + 형용사(+了). 예) 身体越来越好了。",
    level: "error",
  },
  {
    id: "you-you-hen",
    unit: "xingrong",
    title: "又…又… 사이 정도부사",
    re: /又(很|非常|太)[^，。！？]{1,4}又/g,
    why: "又…又… 구문의 형용사에는 很·非常을 붙이지 않아요.",
    fix: "又 + 형용사 + 又 + 형용사. 예) 又温柔又聪明",
    level: "error",
  },
  {
    id: "double-degree",
    unit: "xingrong",
    title: "정도부사 중복",
    re: /(很非常|非常很|很太|太很|很十分|十分很|非常太)/g,
    why: "정도부사는 하나만 써요.",
    fix: "很·非常·太 중 하나만 남겨요.",
    level: "error",
  },
  {
    id: "shi-adj",
    unit: "xingrong",
    title: "형용사 술어문에 是",
    re: new RegExp(`(?:${PRON}|天气|这里|那里|这个|那个|房间|城市|老家)是(?:很|非常|太|真)?${ADJ}(?=[。！？，,.!?]|$)`, "g"),
    why: "형용사는 그 자체로 서술어가 돼요. '~이다'처럼 是를 넣지 않아요.",
    fix: "是를 빼고 很 등을 붙여요. 예) 她很漂亮。 (✗ 她是漂亮)",
    level: "error",
  },
  {
    id: "tai-le",
    unit: "xingrong",
    title: "太…了 짝",
    re: new RegExp(`太${ADJ}(?=[。！？，,.!?]|$)`, "g"),
    why: "'너무 ~하다'의 太는 보통 끝에 了를 붙여 太…了로 써요.",
    fix: "예) 房租太贵了。",
    level: "tip",
  },
  {
    id: "yidian-youdian",
    unit: "xingrong",
    title: "一点儿 / 有点儿 위치",
    re: new RegExp(`一点儿?${ADJ}`, "g"),
    why: "형용사 앞에서 '좀 ~하다(불만)'는 有点儿, 형용사 뒤에서 '조금 더'는 一点儿이에요.",
    fix: "有点儿贵 / 便宜一点儿. (✗ 一点儿贵)",
    level: "error",
    skip: (m, t) => /[有吃喝买看学说写做]$/.test(t.slice(0, m.index)) || (/^一点儿?忙/.test(m[0]) && /帮[^，。！？]{0,3}$/.test(t.slice(0, m.index))),
  },
  {
    id: "ba-neg",
    unit: "ba",
    title: "把자문 부정 위치",
    re: /把[^，。！？]{1,8}?(没有|没|不)[^，。！？]{0,3}/g,
    why: "把자문의 부정사(没·不)와 조동사는 把 앞에 와요.",
    fix: "我没把作业写完。 (✗ 我把作业没写完)",
    level: "error",
  },
  {
    id: "ba-bare",
    unit: "ba",
    title: "把자문 동사 뒤 결과",
    re: /把[^，。！？]{1,8}?(放|拿|吃|喝|看|写|做|洗|打扫|整理|关|开|带|送|忘)(?=[。！？，,.!?]|$)/g,
    why: "把자문의 동사는 혼자 끝나지 않고 결과·방향·了 등 '처치 결과'가 붙어야 해요.",
    fix: "把衣服放进洗衣机 / 把书整理好了 / 把饭吃完了",
    level: "error",
  },
  {
    id: "bei-neg",
    unit: "bei",
    title: "被자문 부정 위치",
    re: /被[^，。！？]{0,6}?(没有|没|不)/g,
    why: "被자문의 부정사(没)는 被 앞에 와요.",
    fix: "我的伞没被拿走。 (✗ 被没拿走)",
    level: "error",
  },
  {
    id: "bei-bare",
    unit: "bei",
    title: "被자문 동사 뒤 결과",
    re: /被[^，。！？]{0,6}?(拿|偷|吃|看|打|骂|带|发现)(?=[。！？，,.!?]|$)/g,
    why: "被자문도 동사 뒤에 결과(走·了·坏 등)를 붙여야 자연스러워요.",
    fix: "被别人拿走了 / 被偷了",
    level: "tip",
  },
  {
    id: "lihe-object",
    unit: "lihe",
    title: "이합동사 + 목적어",
    re: new RegExp(`(见面|帮忙|结婚|毕业|生气|聊天|散步|握手|道歉|请假|跳舞|唱歌|洗澡|睡觉|游泳)(?:了|过)?${PRON}`, "g"),
    why: "见面·帮忙·结婚·毕业·生气 같은 이합동사는 뒤에 목적어를 바로 받지 못해요.",
    fix: "跟朋友见面 / 帮他的忙 / 跟她结婚 / 从大学毕业 / 对我生气",
    level: "error",
    skip: (m, t) => /^(唱歌|跳舞|睡觉|游泳|洗澡)/.test(m[0]) && /[的了]/.test(t[m.index + m[0].length] ?? ""),
  },
  {
    id: "biye-school",
    unit: "lihe",
    title: "毕业 + 학교",
    re: /毕业(?:了)?(大学|高中|中学|学校|[一-鿿]{1,4}大学)/g,
    why: "毕业는 목적어를 받지 못해요.",
    fix: "从大学毕业 / 大学毕业",
    level: "error",
  },
  {
    id: "duration-before-verb",
    unit: "buyu",
    title: "기간(시량보어)의 위치",
    re: new RegExp(`${NUM}${DUR}(?!前|后|以前|以后|里|内|多|左右|的)(学|学习|工作|住|等|睡|看|练|练习|休息|聊)`, "g"),
    why: "'얼마 동안' 했는지는 동사 뒤에 와요(시량보어).",
    fix: "我学了两年汉语。 / 我学汉语学了两年。 (✗ 我两年学汉语)",
    level: "error",
  },
  {
    id: "times-before-verb",
    unit: "buyu",
    title: "횟수(동량보어)의 위치",
    re: new RegExp(`${NUM}(遍|次|趟)(看|读|听|去|写|来|说|做|练)`, "g"),
    why: "'몇 번' 했는지는 동사 뒤에 와요(동량보어).",
    fix: "这部电影我看了三遍。 (✗ 我三遍看了)",
    level: "error",
  },
  {
    id: "time-after-verb",
    unit: "components",
    title: "시간어 위치",
    re: /(起床|吃饭|睡觉|上课|下课|上班|下班|出发|回家|见面)([一二三四五六七八九十两]+点|今天|明天|昨天|早上|晚上|中午|下午|上午)/g,
    why: "'언제' 하는지(시간어)는 동사 앞에 와요.",
    fix: "我七点起床。 (✗ 我起床七点)",
    level: "error",
  },
  {
    id: "place-after-verb",
    unit: "components",
    title: "장소(在…)의 위치",
    re: /(学习|吃饭|工作|看书|见面|聊天|休息|买东西)在[^，。！？]{1,8}/g,
    why: "'어디서' 하는지(在+장소)는 보통 동사 앞에 와요.",
    fix: "我在图书馆学习。 (✗ 我学习在图书馆)",
    level: "error",
  },
  {
    id: "adverb-before-subject",
    unit: "components",
    title: "부사가 주어 앞에",
    re: new RegExp(`(?:^|[，。！？,.!?])\\s*(也|都|还|就|才|又|再|常常|已经)${PRON}`, "g"),
    why: "也·都·还·就·已经 같은 부사는 주어 뒤, 동사 앞에 와요.",
    fix: "我也想去。 (✗ 也我想去)",
    level: "error",
  },
  {
    id: "yi-jiu-order",
    unit: "components",
    title: "一…就… 어순",
    re: new RegExp(`一${PRON}[^，。！？]{1,6}就`, "g"),
    why: "一와 就는 둘 다 주어 뒤, 동사 앞에 와요.",
    fix: "我一回家就看手机。 (✗ 一我回家)",
    level: "error",
  },
  {
    id: "de-adverbial",
    unit: "components",
    title: "的 / 地 구분",
    re: /(认真|努力|高兴|慢慢|快快|安静|仔细|大声|小声|开心)的(学习|工作|说|走|跑|写|看|听|吃|笑|做|复习)/g,
    why: "동사를 꾸미는 부사어 뒤에는 的가 아니라 地를 써요.",
    fix: "认真地学习 / 慢慢地走",
    level: "error",
  },
  {
    id: "de-complement",
    unit: "components",
    title: "정도보어 앞 得",
    re: /(说|跑|唱|写|做|学|走|跳|吃|睡|来)(的|地)(很|非常|太|特别|真|不)/g,
    why: "동사 뒤에서 정도를 말할 때는 得를 써요(정도보어).",
    fix: "说得很流利 / 跑得很快",
    level: "error",
  },
  {
    id: "de-object",
    unit: "components",
    title: "목적어 + 정도보어",
    re: /(说|唱|写|做|打|跳|讲|弹)(汉语|中文|英语|韩语|歌|字|饭|菜|球|舞|话|钢琴)得/g,
    why: "목적어가 있으면 동사를 한 번 더 쓰거나 목적어를 앞으로 보내요.",
    fix: "说汉语说得很好 / 汉语说得很好 (✗ 说汉语得很好)",
    level: "error",
  },
  {
    id: "guo-neg",
    unit: "components",
    title: "경험 过의 부정",
    re: /不[一-鿿]{1,2}过/g,
    why: "'~해 본 적 없다'는 不가 아니라 没(有)…过예요.",
    fix: "我没去过北京。 (✗ 我不去过)",
    level: "error",
    skip: (m) => /^不(过|难过|好过|经过|通过)/.test(m[0]),
  },
  {
    id: "mei-le",
    unit: "components",
    title: "没 + 了",
    re: /没有?(去|来|吃|看|买|做|学|写|喝|听|说|到)了/g,
    why: "没(有)로 부정한 과거 문장에는 了를 붙이지 않아요.",
    fix: "我昨天没去。 (✗ 我昨天没去了)",
    level: "error",
  },
  {
    id: "liang-missing",
    unit: "liang",
    title: "수사 뒤 양사",
    re: /(?<![第星礼])[一两三四五六七八九十几](书|电脑|衣服|手机|电影|床|桌子|椅子|学生|老师|朋友|房间|照片|苹果|杯咖啡)/g,
    why: "중국어는 숫자 뒤에 양사를 꼭 넣어요.",
    fix: "一本书 · 一台电脑 · 一件衣服 · 一张照片 · 一个朋友",
    level: "error",
    skip: (m, t) => /^一(起|定|样|直|共|般|切|边)/.test(t.slice(m.index)),
  },
  {
    id: "er-liang",
    unit: "liang",
    title: "二 / 两",
    re: /(?<![十第])二(个|本|张|件|位|杯|只|条|次|遍|天|年)/g,
    why: "양사 앞에서 '둘'은 二가 아니라 两을 써요.",
    fix: "两个人 · 两本书 (✗ 二个人)",
    level: "error",
  },
  {
    id: "cunxian-zai",
    unit: "cunxian",
    title: "존현문 앞 在",
    re: /(?:^|[，。！？])\s*在[^，。！？]{1,8}?(放|挂|坐|站|住|写|停)着/g,
    why: "존현문(장소+동사+着+사물)은 장소가 주어 자리라 앞에 在를 쓰지 않아요.",
    fix: "桌子上放着一台电脑。 (✗ 在桌子上放着…)",
    level: "error",
  },
  {
    id: "suiran-pair",
    unit: "components",
    title: "虽然…但是 짝",
    re: /虽然[^。！？]*$/g,
    why: "虽然을 쓰면 뒷절에 但是·可是·却·还是를 짝으로 써요.",
    fix: "虽然下雨，但是我还是去了。",
    level: "tip",
    skip: (m) => /(但|可是|却|还是|不过)/.test(m[0]),
  },
  {
    id: "budan-pair",
    unit: "components",
    title: "不但…而且 짝",
    re: /不(?:但|仅)[^。！？]*$/g,
    why: "不但(不仅)은 뒷절의 而且·也·还와 짝을 이뤄요.",
    fix: "不但交通方便，而且机会多。",
    level: "tip",
    skip: (m) => /(而且|也|还|更)/.test(m[0]),
  },
  {
    id: "dangzuo",
    unit: "components",
    title: "当做/当作의 뜻",
    re: /(?:^|[，。！？,.!?\s])(?:我|你|他|她|我们|他们|大家)?(?:现在|以后|也|就|还)?(当做|当作)[^，。！？]{1,8}/g,
    why: "当做·当作는 '把 A 当做 B(A를 B로 여기다·간주하다)'로 써요. '~가 되다, ~로 지내다'라면 当이나 做 하나만 써요.",
    fix: "做全职儿女 / 当全职儿女 · 把他当做朋友",
    level: "tip",
    skip: (m) => /当[做作](没|不|一回事)|当作家/.test(m[0]),
  },
  {
    id: "chule-pair",
    unit: "components",
    title: "除了…(以外)，还/也/都",
    re: /除了[^。！？]*$/g,
    why: "除了는 '除了 + 명사·동사구 + (以外)' 뒤에 还·也(포함) 또는 都(제외)를 짝으로 써요. 문장 끝에 혼자 쓰지 않아요.",
    fix: "除了打工以外，我还想学游泳。 / 除了他，大家都来了。",
    level: "error",
    skip: (m) => /除了.+(还|也|都|以外|之外)/.test(m[0]),
  },
  {
    id: "he-clause",
    unit: "components",
    title: "和로 문장 잇기",
    re: /[，,]\s*和(?=我|你|他|她|我们|也|还|就|是|很|[一-鿿]了)/g,
    why: "和는 명사끼리만 이어요. 문장(절)을 이을 때는 而且·还·然后 등을 써요.",
    fix: "我去了商店，然后去了银行。 (✗ …，和去了银行)",
    level: "tip",
  },
  {
    id: "punct",
    unit: "components",
    title: "문장부호",
    re: /[一-鿿][,.!?](?=\s*[一-鿿]|\s*$)/g,
    why: "중국어 문장에는 영문 , . 대신 중국어 문장부호 ，。！？를 써요.",
    fix: "我很忙，可是很开心。",
    level: "tip",
  },
  // ── 한국인이 자주 틀리는 실생활 문법 12가지 가이드(2026-11) 반영 ──
  {
    id: "shi-hen-adj",
    unit: "xingrong",
    title: "是 + 很 + 형용사",
    re: new RegExp(`(?<!${PRON})是(?:很|非常|特别|十分)${ADJ}(?=[。！？，,.!?]|$)`, "g"),
    why: "형용사가 그대로 서술어라 是가 필요 없어요. ('정말 그렇다'고 강조할 때만 是를 세게 읽어 써요.)",
    fix: "我今天很忙。 (✗ 我今天是很忙)",
    level: "tip",
  },
  {
    id: "lihe-name",
    unit: "lihe",
    title: "이합동사 + 사람 이름",
    re: /(见面|结婚)(?![了过以之的时吧吗呢前后那纪典证礼照对会一二三四五六七八九十两几半多])[一-鿿]{1,3}(?=了|[。！？，,]|$)/g,
    why: "见面·结婚은 이미 '동사+목적어'라 뒤에 사람을 바로 못 받아요. 跟 + 사람 + 见面/结婚으로 써요.",
    fix: "他跟小美结婚了。 · 我昨天跟他见面了。",
    level: "error",
    // 대명사가 오는 경우는 lihe-object 가 이미 잡는다
    skip: (m) => new RegExp(`^(见面|结婚)${PRON}`).test(m[0]),
  },
  {
    id: "bu-past",
    unit: "components",
    title: "지난 일의 부정은 没",
    re: /(昨天|前天|上周|上星期|上个星期|上个月|去年|刚才)[^，。！？]{0,6}?不(去|来|吃|喝|看|买|做|学习|上课|上班|回|见)/g,
    why: "이미 지난 일을 '안 했다'고 할 때는 不가 아니라 没예요. 不는 의지·습관·미래에 써요.",
    fix: "我昨天没去学校。 (습관이면 OK: 我以前不吃辣)",
    level: "error",
    skip: (_m, t) => /想|愿意|肯|敢|会|能|让|叫|以前|每|总|常|一直|从来|都/.test(t),
  },
  {
    id: "mei-future",
    unit: "components",
    title: "앞으로의 일은 不",
    re: /(明天|后天|下周|下星期|下个星期|下个月|明年|以后|将来)[^，。！？]{0,6}?没有?(去|来|吃|喝|看|买|做|学习|上课|上班|回|见)/g,
    why: "没는 '아직 안 했다 / 안 했다(사실)'예요. 앞으로 안 할 거라면 不를 써요.",
    fix: "我明天不去公司。",
    level: "error",
    skip: (_m, t) => /还|到|如果|要是|万一|的话/.test(t),
  },
  {
    id: "qing-youdian",
    unit: "components",
    title: "부탁할 때는 형용사 + 一点儿",
    re: /请[^，。！？]{0,8}?有一?点儿?[一-鿿]/g,
    why: "有一点儿 + 형용사는 '좀 ~해서 아쉽다(불만)'예요. 부탁·비교는 형용사 뒤에 一点儿을 붙여요.",
    fix: "请你说话慢一点儿。 · 便宜一点儿吧。",
    level: "error",
  },
  {
    id: "zai-past",
    unit: "components",
    title: "이미 일어난 '또'는 又",
    re: /(昨天|前天|上次|刚才|上周|上星期|上个星期|上个月|去年)[^，。！？]{0,8}?再(?!见)[一-鿿]{1,3}了/g,
    why: "再는 앞으로 할 '다시'예요. 이미 또 일어난 일은 又를 써요.",
    fix: "他昨天又来找我了。 · 欢迎你下次再来！",
    level: "error",
  },
  {
    id: "you-future",
    unit: "components",
    title: "앞으로의 '또'는 再",
    re: /(下次|明天|后天|以后|下周|下星期|下个星期|下个月|明年|改天)[^，。！？]{0,6}?又(来|去|见|说|做|吃|看|买|玩)(?!了)/g,
    why: "又는 이미 또 일어난 일에 써요. 다음에 또 할 일은 再예요.",
    fix: "欢迎你下次再来！ · 明天再说吧。",
    level: "error",
    skip: (m, t) => /又[一-鿿]{1,3}又/.test(t.slice(m.index)),
  },
  {
    id: "liang-tiao-wenti",
    unit: "liang",
    title: "问题의 양사",
    re: /[一两几这那每三四五六七八九十]条问题/g,
    why: "条는 길쭉한 것(路·河)이나 뉴스·문자·건의(新闻·短信·建议)에 써요. 问题는 个로 세요.",
    fix: "我有一个问题。 · 两个问题",
    level: "error",
  },
  {
    id: "liang-ge-dianying",
    unit: "liang",
    title: "电影의 양사",
    re: /[一两几这那每三四五六七八九十]个电影/g,
    why: "말로는 个도 쓰지만, 작문에서는 영화 한 편을 部로 세는 게 자연스러워요. (상영 한 회는 场)",
    fix: "我看了一部电影。",
    level: "tip",
  },
  {
    id: "zai-qu",
    unit: "components",
    title: "在 + 장소 + 去/来",
    re: /在(家|学校|公司|这儿|那儿|这里|那里|[一-鿿]{1,3}?)(?<![看起出下过回上进])(去|来)(?=[。！？，,]|$)|去家(?![里人具乡])/g,
    why: "在는 '~에서(동작하는 곳)'예요. 가는 곳은 去 + 장소로, 집에 가는 건 回家로 써요.",
    fix: "我回家。 · 我去学校。 · 我在家学习。",
    level: "error",
  },
  {
    id: "zai-target",
    unit: "components",
    title: "대상의 '~에게'를 在로",
    re: /在(你|我|他|她|我们|你们|他们|老师|朋友|妈妈|爸爸)(打电话|发短信|发微信|写信|很好|不好|好|说话|道歉)/g,
    why: "在는 장소예요. 행동을 건넬 때는 给, 태도·감정은 对, 본받거나 향할 때는 向을 써요.",
    fix: "我给你打电话。 · 他对我很好。 · 我们要向他学习。",
    level: "error",
  },
  {
    id: "le-times",
    unit: "buyu",
    title: "횟수 경험은 过",
    re: /([去来到看吃])了([一-鿿]{1,4})([一两三四五六七八九十几]+次)/g,
    why: "'~해 본 적이 몇 번 있다'는 경험이라 过가 자연스러워요. (올해·지난달처럼 기간을 정해 '몇 번 했다'면 了도 OK)",
    fix: "我去过北京三次。 · 今年我去了三次北京。",
    level: "tip",
    skip: (_m, t) => /今年|去年|这个月|上个月|这周|上周|这学期|上学期|昨天|最近|已经/.test(t),
  },
  // ── 회상·깨달음·반전 표현 (2026-11 추가: 실제 작문 교정 사례 · 회화/격식 표현 자료 기준) ──
  {
    id: "pian-hua",
    unit: "liang",
    title: "话의 양사(番/些)",
    re: /[这那一](片)话(?!题)/g,
    why: "'말(话)'을 세는 양사로 片은 쓰지 않아요. 발음이 비슷한 番(fān)과 헷갈리기 쉬워요.",
    fix: "那番话 (그 말) · 那些话 (그 말들) — 예) 我以为你那番话是假的。",
    level: "error",
  },
  {
    id: "ko-in-zh",
    unit: "components",
    title: "중국어 문장 속 한국어",
    re: /[가-힣]+(?:\s+[가-힣]+)*/g,
    why: "중국어 문장 안에 한국어가 섞였어요. 생각이 막힌 부분은 중국어 단어로 바꿔 써야 해요.",
    fix: "예) 돌발 상황 대처 수요 → 应急需求 · 突发情况的应对需求",
    level: "error",
    // 한자가 하나도 없는 줄(메모·번역 줄)은 건너뛴다
    skip: (_m, t) => !/[一-鿿]/.test(t),
  },
  {
    id: "en-in-zh",
    unit: "components",
    title: "중국어 문장 속 영어 단어",
    re: /(?<![A-Za-z])[a-z]{4,}(?![A-Za-z])/g,
    why: "중국어 문장 안에 영어 단어가 섞였어요. HSK·APP 같은 약어가 아니라면 중국어로 바꿔 써요.",
    fix: "예) emergency → 紧急情况 · 应急 / feedback → 反馈 / deadline → 截止日期",
    level: "tip",
    skip: (_m, t) => !/[一-鿿]/.test(t),
  },
  {
    id: "xiang-zhihou",
    unit: "components",
    title: "想一想之后 → 回想起来 / 仔细一想",
    re: /(?:再)?想(?:一想|想|了想)之后/g,
    why: "틀린 말은 아니지만, '다시 생각해 보니 ~였다'는 깨달음은 现在回想起来 · 仔细一想 · 事后想想이 훨씬 자연스러워요. 之后를 붙이면 장황해져요.",
    fix: "现在回想起来，才发现你说的都是实话。 / 仔细一想，其实挺有道理的。 (발표·보고서라면: 回顾整个过程 · 复盘来看)",
    level: "tip",
  },
  {
    id: "yuanlai-shi",
    unit: "components",
    title: "原来 뒤 是 빠짐",
    re: /原来(误会|一场误会|这样)(?!的)/g,
    why: "'알고 보니 ~였다'로 명사를 받을 때는 原来是…로 是를 넣어요.",
    fix: "闹了半天，原来是一场误会！ · 原来是这样！",
    level: "tip",
  },
  {
    id: "yiwei-opinion",
    unit: "components",
    title: "以为 = '(잘못) ~인 줄 알았다'",
    re: /我(?:们)?(?:一直|还|本来)?以为/g,
    why: "以为는 보통 '~인 줄 알았는데 (사실은 아니었다)'예요. 지금 내 의견을 말하는 거라면 我觉得 · 我认为를 써요.",
    fix: "의견: 我觉得这个方法很好。 / 반전: 我以为他不来，没想到他来了。 · 起初我们以为……，但事实上……",
    level: "tip",
    // 같은 문장에 반전(그런데·사실은·알고 보니)이 있으면 바르게 쓴 것
    skip: (_m, t) => /可是|但是|但|却|其实|原来|没想到|结果|才|竟然|事实上|实际上|谁知/.test(t),
  },
];

export interface GrammarHit {
  rule: GrammarRule;
  /** 문제가 된 부분 */
  text: string;
  /** 문장 속 위치 */
  index: number;
}

/** 문장별로 규칙을 돌려 의심 부분을 찾는다(같은 규칙의 중복은 한 번만). */
export function checkGrammar(input: string): GrammarHit[] {
  const hits: GrammarHit[] = [];
  const text = input.replace(/\r/g, "");
  // 문장 단위(짝 규칙이 문장 안에서만 보도록)
  const sentences: { s: string; at: number }[] = [];
  const re = /[^。！？!?\n]+[。！？!?]?/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) sentences.push({ s: m[0], at: m.index });

  for (const rule of GRAMMAR_RULES) {
    for (const { s, at } of sentences) {
      const body = s.replace(/[。！？!?]$/, "");
      const r = new RegExp(rule.re.source, rule.re.flags.includes("g") ? rule.re.flags : rule.re.flags + "g");
      let mm: RegExpExecArray | null;
      while ((mm = r.exec(rule.id === "punct" ? s : body))) {
        if (mm[0] === "") {
          r.lastIndex++;
          continue;
        }
        if (rule.skip?.(mm, rule.id === "punct" ? s : body)) continue;
        if (!hits.some((h) => h.rule.id === rule.id && h.text === mm![0])) {
          hits.push({ rule, text: mm[0].replace(/^[，。！？,.!?\s]+/, ""), index: at + mm.index });
        }
      }
    }
  }
  return hits.sort((a, b) => (a.rule.level === b.rule.level ? a.index - b.index : a.rule.level === "error" ? -1 : 1));
}
