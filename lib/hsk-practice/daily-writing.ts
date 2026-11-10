// 오늘의 작문 (무료) — 날마다 바뀌는 주제 + 꼭 쓸 문형 + 힌트 단어 + 모범 답안.
// AI 첨삭 없이: 문형·길이·문장 수를 자동 점검하고, 모범 답안과 '자주 틀리는 점'으로 스스로 비교한다.
// 기록은 이 기기 브라우저(localStorage)에 날짜별로 남긴다.

export interface DailyPrompt {
  id: string;
  topic: string;
  task: string;
  pattern: { zh: string; ko: string; ex: string; exK: string };
  /** 문형 점검 — 바깥 배열은 모두 만족, 안쪽 배열은 그중 하나만 있으면 됨 */
  need: string[][];
  words: { h: string; p: string; k: string }[];
  model: { zh: string; p: string; k: string };
  tip: string;
}

export const DAILY_PROMPTS: DailyPrompt[] = [
  {
    id: "routine",
    topic: "나의 하루 일과",
    task: "아침에 일어나서 학교(회사)에 가기까지를 순서대로 써 보세요.",
    pattern: { zh: "先……然后……", ko: "먼저 ~하고, 그다음에 ~하다 (순서)", ex: "我先洗澡，然后吃饭。", exK: "나는 먼저 샤워하고, 그다음에 밥을 먹는다." },
    need: [["先"], ["然后"]],
    words: [
      { h: "起床", p: "qǐchuáng", k: "일어나다" },
      { h: "早饭", p: "zǎofàn", k: "아침밥" },
      { h: "上课", p: "shàngkè", k: "수업하다" },
    ],
    model: { zh: "我每天七点起床，先吃早饭，然后去学校上课。", p: "Wǒ měitiān qī diǎn qǐchuáng, xiān chī zǎofàn, ránhòu qù xuéxiào shàngkè.", k: "나는 매일 7시에 일어나서, 먼저 아침을 먹고 그다음에 학교에 수업하러 간다." },
    tip: "시간어(七点·每天)는 동사 앞, 주어 바로 뒤나 문장 맨 앞에 와요. ✗ 我起床七点",
  },
  {
    id: "weekend",
    topic: "이번 주말 계획",
    task: "이번 주말에 누구와 무엇을 할지 써 보세요.",
    pattern: { zh: "打算 + 동사", ko: "~할 계획이다", ex: "我打算去北京旅游。", exK: "나는 베이징에 여행 갈 계획이다." },
    need: [["打算", "计划", "准备"]],
    words: [
      { h: "周末", p: "zhōumò", k: "주말" },
      { h: "一起", p: "yìqǐ", k: "함께" },
      { h: "电影", p: "diànyǐng", k: "영화" },
    ],
    model: { zh: "周末我打算和朋友一起去看电影，晚上再去吃火锅。", p: "Zhōumò wǒ dǎsuàn hé péngyou yìqǐ qù kàn diànyǐng, wǎnshang zài qù chī huǒguō.", k: "주말에 나는 친구와 함께 영화를 보러 가고, 저녁에는 훠궈를 먹으러 갈 계획이다." },
    tip: "'和朋友一起'처럼 함께하는 사람은 동사 앞에 둬요. ✗ 我去看电影和朋友",
  },
  {
    id: "room",
    topic: "내 방 소개",
    task: "내 방에 무엇이 어디에 있는지 묘사해 보세요.",
    pattern: { zh: "장소 + 동사 + 着 + 사물", ko: "~에 ~이 (놓여) 있다 (존현문)", ex: "墙上挂着一张照片。", exK: "벽에 사진 한 장이 걸려 있다." },
    need: [["着"]],
    words: [
      { h: "书桌", p: "shūzhuō", k: "책상" },
      { h: "放", p: "fàng", k: "놓다" },
      { h: "挂", p: "guà", k: "걸다" },
    ],
    model: { zh: "我的房间不大。书桌上放着一台电脑，墙上挂着一张全家福。", p: "Wǒ de fángjiān bú dà. Shūzhuō shang fàngzhe yì tái diànnǎo, qiáng shang guàzhe yì zhāng quánjiāfú.", k: "내 방은 크지 않다. 책상 위에 컴퓨터 한 대가 놓여 있고, 벽에는 가족사진 한 장이 걸려 있다." },
    tip: "존현문은 장소가 주어 자리에 와요. 장소 앞에 在를 붙이지 않아요. ✗ 在书桌上放着…",
  },
  {
    id: "compare-city",
    topic: "고향과 서울 비교",
    task: "고향(또는 사는 동네)과 다른 도시를 비교해 보세요.",
    pattern: { zh: "A 比 B + 형용사 (+ 多了/一点儿)", ko: "A가 B보다 ~하다", ex: "今天比昨天冷一点儿。", exK: "오늘이 어제보다 조금 춥다." },
    need: [["比"]],
    words: [
      { h: "老家", p: "lǎojiā", k: "고향" },
      { h: "热闹", p: "rènao", k: "번화하다" },
      { h: "安静", p: "ānjìng", k: "조용하다" },
    ],
    model: { zh: "首尔比我的老家热闹多了，但是老家比首尔安静，空气也更好。", p: "Shǒu'ěr bǐ wǒ de lǎojiā rènao duō le, dànshì lǎojiā bǐ Shǒu'ěr ānjìng, kōngqì yě gèng hǎo.", k: "서울은 내 고향보다 훨씬 번화하지만, 고향은 서울보다 조용하고 공기도 더 좋다." },
    tip: "比 문장에는 很·非常을 쓰지 않아요. ✗ 首尔比老家很热闹 → 热闹多了 / 更热闹",
  },
  {
    id: "clean",
    topic: "방 청소하기",
    task: "청소하면서 물건을 어떻게 정리했는지 써 보세요.",
    pattern: { zh: "把 + 목적어 + 동사 + 결과/방향", ko: "~을 …해 놓다 (처치문)", ex: "我把书放回书架上了。", exK: "나는 책을 책장에 다시 꽂아 놓았다." },
    need: [["把"]],
    words: [
      { h: "衣服", p: "yīfu", k: "옷" },
      { h: "洗衣机", p: "xǐyījī", k: "세탁기" },
      { h: "整理", p: "zhěnglǐ", k: "정리하다" },
    ],
    model: { zh: "今天我打扫了房间。我把脏衣服放进了洗衣机，又把书整理好了。", p: "Jīntiān wǒ dǎsǎo le fángjiān. Wǒ bǎ zāng yīfu fàngjìn le xǐyījī, yòu bǎ shū zhěnglǐ hǎo le.", k: "오늘 나는 방을 청소했다. 더러운 옷을 세탁기에 넣고, 책도 다 정리했다." },
    tip: "把 뒤 동사는 혼자 끝나지 않아요 — 进·好·完 같은 결과를 붙여요. ✗ 我把衣服放",
  },
  {
    id: "lost",
    topic: "잃어버린 물건",
    task: "물건을 잃어버리거나 망가졌던 일을 써 보세요.",
    pattern: { zh: "A 被 (B) + 동사 + 결과", ko: "A가 (B에 의해) ~당하다 (피동문)", ex: "我的自行车被偷了。", exK: "내 자전거를 도둑맞았다." },
    need: [["被"]],
    words: [
      { h: "雨伞", p: "yǔsǎn", k: "우산" },
      { h: "拿走", p: "názǒu", k: "가져가다" },
      { h: "弄坏", p: "nònghuài", k: "망가뜨리다" },
    ],
    model: { zh: "昨天我的雨伞被别人拿走了，我只好淋着雨回家。", p: "Zuótiān wǒ de yǔsǎn bèi biérén názǒu le, wǒ zhǐhǎo línzhe yǔ huí jiā.", k: "어제 누군가 내 우산을 가져가 버려서, 나는 하는 수 없이 비를 맞으며 집에 왔다." },
    tip: "被 문장도 동사 뒤에 결과(走了·坏了)가 필요해요. 부정은 没(有)를 被 앞에: 没被拿走",
  },
  {
    id: "duration",
    topic: "중국어를 배운 기간",
    task: "중국어(또는 다른 것)를 얼마나 배웠고 어떻게 배우는지 써 보세요.",
    pattern: { zh: "동사 + 了 + 기간 (+ 了)", ko: "~한 지 …이 되었다 (시량보어)", ex: "我在韩国住了三年了。", exK: "나는 한국에서 3년째 살고 있다." },
    need: [["了"], ["年", "个月", "天", "小时", "星期"]],
    words: [
      { h: "汉语", p: "Hànyǔ", k: "중국어" },
      { h: "坚持", p: "jiānchí", k: "꾸준히 하다" },
      { h: "进步", p: "jìnbù", k: "늘다, 진보" },
    ],
    model: { zh: "我学汉语学了两年了。我每天坚持听写，觉得自己进步了不少。", p: "Wǒ xué Hànyǔ xué le liǎng nián le. Wǒ měitiān jiānchí tīngxiě, juéde zìjǐ jìnbù le bù shǎo.", k: "나는 중국어를 배운 지 2년이 됐다. 매일 꾸준히 받아쓰기를 해서 많이 늘었다고 느낀다." },
    tip: "기간은 동사 뒤에! 목적어가 있으면 동사를 한 번 더: 学汉语学了两年. ✗ 我两年学汉语",
  },
  {
    id: "food",
    topic: "좋아하는 음식",
    task: "좋아하는 음식과 그 이유를 써 보세요.",
    pattern: { zh: "因为……，所以……", ko: "~때문에, 그래서 ~하다", ex: "因为下雨，所以我没出去。", exK: "비가 와서 나는 나가지 않았다." },
    need: [["因为"], ["所以"]],
    words: [
      { h: "火锅", p: "huǒguō", k: "훠궈" },
      { h: "辣", p: "là", k: "맵다" },
      { h: "香", p: "xiāng", k: "향긋하다, 맛있다" },
    ],
    model: { zh: "我最喜欢吃火锅。因为火锅又辣又香，所以天冷的时候我常常去吃。", p: "Wǒ zuì xǐhuan chī huǒguō. Yīnwèi huǒguō yòu là yòu xiāng, suǒyǐ tiān lěng de shíhou wǒ chángcháng qù chī.", k: "나는 훠궈를 제일 좋아한다. 훠궈는 맵고 맛있어서 날이 추울 때 자주 먹으러 간다." },
    tip: "'喜欢' 뒤에 동사를 붙이면 자연스러워요: 喜欢吃火锅 (그냥 喜欢火锅도 되지만 吃가 더 구체적)",
  },
  {
    id: "health",
    topic: "요즘 생긴 변화",
    task: "요즘 나에게 생긴 변화(건강·실력·습관)를 써 보세요.",
    pattern: { zh: "越来越 + 형용사", ko: "점점 더 ~해지다", ex: "天气越来越冷了。", exK: "날씨가 점점 추워진다." },
    need: [["越来越"]],
    words: [
      { h: "跑步", p: "pǎobù", k: "달리기하다" },
      { h: "身体", p: "shēntǐ", k: "몸, 건강" },
      { h: "习惯", p: "xíguàn", k: "습관" },
    ],
    model: { zh: "最近我每天早上跑步，身体越来越好了，也养成了早睡的习惯。", p: "Zuìjìn wǒ měitiān zǎoshang pǎobù, shēntǐ yuè lái yuè hǎo le, yě yǎngchéng le zǎo shuì de xíguàn.", k: "요즘 나는 매일 아침 달리기를 해서 몸이 점점 좋아졌고, 일찍 자는 습관도 생겼다." },
    tip: "越来越 뒤에는 很·非常을 쓰지 않아요. ✗ 越来越很好",
  },
  {
    id: "travel",
    topic: "가 본 여행지",
    task: "가 본 곳 중 기억에 남는 곳을 써 보세요.",
    pattern: { zh: "동사 + 过", ko: "~해 본 적 있다 (경험)", ex: "我吃过北京烤鸭。", exK: "나는 베이징 오리구이를 먹어 본 적 있다." },
    need: [["过"]],
    words: [
      { h: "夜景", p: "yèjǐng", k: "야경" },
      { h: "漂亮", p: "piàoliang", k: "예쁘다" },
      { h: "难忘", p: "nánwàng", k: "잊기 어렵다" },
    ],
    model: { zh: "我去过上海。那里的夜景非常漂亮，真让人难忘。", p: "Wǒ qùguo Shànghǎi. Nàli de yèjǐng fēicháng piàoliang, zhēn ràng rén nánwàng.", k: "나는 상하이에 가 본 적이 있다. 그곳 야경은 정말 아름다워서 잊을 수가 없다." },
    tip: "경험의 부정은 没(有)…过: 我没去过北京. ✗ 我不去过",
  },
  {
    id: "rain",
    topic: "그래도 한 일",
    task: "힘든 상황이었지만 그래도 해낸 일을 써 보세요.",
    pattern: { zh: "虽然……，但是……", ko: "비록 ~이지만, ~하다", ex: "虽然很累，但是很开心。", exK: "피곤하지만 즐겁다." },
    need: [["虽然"], ["但是", "可是", "但"]],
    words: [
      { h: "下雨", p: "xià yǔ", k: "비가 오다" },
      { h: "还是", p: "háishi", k: "그래도, 여전히" },
      { h: "图书馆", p: "túshūguǎn", k: "도서관" },
    ],
    model: { zh: "虽然今天下大雨，但是我还是去图书馆复习了三个小时。", p: "Suīrán jīntiān xià dà yǔ, dànshì wǒ háishi qù túshūguǎn fùxí le sān ge xiǎoshí.", k: "오늘 비가 많이 왔지만 나는 그래도 도서관에 가서 3시간 복습했다." },
    tip: "虽然과 但是는 짝으로 써요. 한국어처럼 '~지만'만 쓰고 但是를 빼먹지 않기!",
  },
  {
    id: "meet",
    topic: "누군가를 만나는 약속",
    task: "만나기로 한 사람과 약속 내용을 써 보세요.",
    pattern: { zh: "跟/和 + 사람 + 见面", ko: "~와 만나다 (이합동사)", ex: "我跟她见过面。", exK: "나는 그녀를 만난 적 있다." },
    need: [["见面", "见过面", "见了面"]],
    words: [
      { h: "同学", p: "tóngxué", k: "동창, 학우" },
      { h: "约", p: "yuē", k: "약속하다" },
      { h: "咖啡馆", p: "kāfēiguǎn", k: "카페" },
    ],
    model: { zh: "我约了老同学明天下午见面，我们打算在学校旁边的咖啡馆聊天。", p: "Wǒ yuē le lǎo tóngxué míngtiān xiàwǔ jiànmiàn, wǒmen dǎsuàn zài xuéxiào pángbiān de kāfēiguǎn liáotiān.", k: "나는 옛 동창과 내일 오후에 만나기로 했고, 학교 옆 카페에서 이야기할 생각이다." },
    tip: "见面은 목적어를 못 받아요. ✗ 我见面朋友 → 我跟朋友见面",
  },
  {
    id: "dream",
    topic: "장래 희망",
    task: "앞으로 하고 싶은 일과 그것을 위해 하는 노력을 써 보세요.",
    pattern: { zh: "想 + 成为/当 + 직업", ko: "~이 되고 싶다", ex: "我想当医生。", exK: "나는 의사가 되고 싶다." },
    need: [["成为", "当"]],
    words: [
      { h: "以后", p: "yǐhòu", k: "나중에" },
      { h: "努力", p: "nǔlì", k: "노력하다" },
      { h: "梦想", p: "mèngxiǎng", k: "꿈" },
    ],
    model: { zh: "我以后想成为一名中文老师，所以现在每天都在努力学习。", p: "Wǒ yǐhòu xiǎng chéngwéi yì míng Zhōngwén lǎoshī, suǒyǐ xiànzài měitiān dōu zài nǔlì xuéxí.", k: "나는 나중에 중국어 선생님이 되고 싶어서, 지금 매일 열심히 공부하고 있다." },
    tip: "직업 앞 양사는 名(공식적)이나 个를 써요: 一名老师",
  },
  {
    id: "phone",
    topic: "습관처럼 하는 일",
    task: "어떤 일을 하자마자 습관적으로 하는 행동을 써 보세요.",
    pattern: { zh: "一……就……", ko: "~하자마자 ~하다", ex: "我一到家就睡觉了。", exK: "나는 집에 오자마자 잤다." },
    need: [["一"], ["就"]],
    words: [
      { h: "手机", p: "shǒujī", k: "휴대폰" },
      { h: "回家", p: "huí jiā", k: "집에 돌아가다" },
      { h: "放松", p: "fàngsōng", k: "쉬다, 긴장을 풀다" },
    ],
    model: { zh: "我一回家就看手机，这样可以放松一下，可是常常看得太久。", p: "Wǒ yì huí jiā jiù kàn shǒujī, zhèyàng kěyǐ fàngsōng yíxià, kěshì chángcháng kàn de tài jiǔ.", k: "나는 집에 오자마자 휴대폰을 본다. 그러면 좀 쉴 수 있지만, 자주 너무 오래 보게 된다." },
    tip: "一와 就 모두 동사 앞! 주어는 一 앞에: 我一回家就… ✗ 一我回家",
  },
  {
    id: "shopping",
    topic: "최근에 산 물건",
    task: "최근에 산 물건을 언제, 어디서, 어떻게 샀는지 써 보세요.",
    pattern: { zh: "是 + 시간/장소/방식 + 동사 + 的", ko: "(이미 일어난 일의) 언제·어디서·어떻게를 강조", ex: "我是坐地铁来的。", exK: "나는 지하철을 타고 왔다." },
    need: [["是"], ["的"]],
    words: [
      { h: "网上", p: "wǎng shang", k: "온라인" },
      { h: "便宜", p: "piányi", k: "싸다" },
      { h: "质量", p: "zhìliàng", k: "품질" },
    ],
    model: { zh: "这件外套是我上个月在网上买的，又便宜质量又好。", p: "Zhè jiàn wàitào shì wǒ shàng ge yuè zài wǎng shang mǎi de, yòu piányi zhìliàng yòu hǎo.", k: "이 외투는 내가 지난달에 온라인에서 산 건데, 싸고 품질도 좋다." },
    tip: "是…的는 이미 일어난 일에만 써요. 앞으로 할 일에는 ✗",
  },
  {
    id: "talent",
    topic: "친구의 특기",
    task: "잘하는 것이 있는 친구(또는 가족)를 소개해 보세요.",
    pattern: { zh: "동사 + 得 + 정도", ko: "~하는 정도가 …하다 (정도보어)", ex: "他跑得很快。", exK: "그는 빨리 달린다." },
    need: [["得"]],
    words: [
      { h: "唱歌", p: "chàng gē", k: "노래하다" },
      { h: "流利", p: "liúlì", k: "유창하다" },
      { h: "厉害", p: "lìhai", k: "대단하다" },
    ],
    model: { zh: "我的朋友唱歌唱得非常好，汉语也说得很流利，真厉害。", p: "Wǒ de péngyou chàng gē chàng de fēicháng hǎo, Hànyǔ yě shuō de hěn liúlì, zhēn lìhai.", k: "내 친구는 노래를 정말 잘 부르고 중국어도 유창하게 해서 정말 대단하다." },
    tip: "목적어가 있으면 동사를 반복하거나 앞으로: 唱歌唱得好 / 歌唱得好. ✗ 唱得歌好",
  },
  {
    id: "exam",
    topic: "시험 준비",
    task: "다가오는 시험이나 목표를 위해 무엇을 하면 되는지 써 보세요.",
    pattern: { zh: "只要……就……", ko: "~하기만 하면 ~하다 (충분조건)", ex: "只要你来，我就高兴。", exK: "네가 오기만 하면 나는 기쁘다." },
    need: [["只要"], ["就"]],
    words: [
      { h: "复习", p: "fùxí", k: "복습하다" },
      { h: "通过", p: "tōngguò", k: "통과하다" },
      { h: "考试", p: "kǎoshì", k: "시험" },
    ],
    model: { zh: "下个月有HSK考试。只要每天认真复习，我就一定能通过。", p: "Xià ge yuè yǒu HSK kǎoshì. Zhǐyào měitiān rènzhēn fùxí, wǒ jiù yídìng néng tōngguò.", k: "다음 달에 HSK 시험이 있다. 매일 열심히 복습하기만 하면 나는 꼭 합격할 수 있다." },
    tip: "就는 뒷절 주어 뒤, 동사 앞에 와요: 我就能… ✗ 就我能…",
  },
  {
    id: "movie",
    topic: "여러 번 본 영화·드라마",
    task: "여러 번 본 영화(드라마)와 그 이유를 써 보세요.",
    pattern: { zh: "동사 + 了 + 횟수(遍/次)", ko: "~을 몇 번 하다 (동량보어)", ex: "这本书我看了两遍。", exK: "이 책을 나는 두 번 읽었다." },
    need: [["遍", "次"]],
    words: [
      { h: "电视剧", p: "diànshìjù", k: "드라마" },
      { h: "感人", p: "gǎnrén", k: "감동적이다" },
      { h: "演员", p: "yǎnyuán", k: "배우" },
    ],
    model: { zh: "这部电视剧我看了三遍，因为故事很感人，演员也演得特别好。", p: "Zhè bù diànshìjù wǒ kàn le sān biàn, yīnwèi gùshi hěn gǎnrén, yǎnyuán yě yǎn de tèbié hǎo.", k: "이 드라마를 나는 세 번 봤다. 이야기가 감동적이고 배우들 연기도 아주 좋기 때문이다." },
    tip: "遍은 처음부터 끝까지 한 번, 次는 그냥 횟수. 횟수는 동사 뒤에! ✗ 我三遍看了",
  },
  {
    id: "family",
    topic: "가족 소개",
    task: "가족 중 한 사람의 성격·특징을 써 보세요.",
    pattern: { zh: "又 + 형용사 + 又 + 형용사", ko: "~하기도 하고 ~하기도 하다", ex: "这个苹果又大又甜。", exK: "이 사과는 크고 달다." },
    need: [["又"]],
    words: [
      { h: "温柔", p: "wēnróu", k: "다정하다" },
      { h: "聪明", p: "cōngming", k: "똑똑하다" },
      { h: "关心", p: "guānxīn", k: "관심을 갖다, 챙기다" },
    ],
    model: { zh: "我妈妈又温柔又聪明，她总是很关心我的学习和身体。", p: "Wǒ māma yòu wēnróu yòu cōngming, tā zǒngshì hěn guānxīn wǒ de xuéxí hé shēntǐ.", k: "우리 엄마는 다정하고 똑똑하시다. 늘 내 공부와 건강을 챙겨 주신다." },
    tip: "又…又… 사이 형용사에는 很을 붙이지 않아요. ✗ 又很温柔又很聪明",
  },
  {
    id: "vacation",
    topic: "방학 계획",
    task: "방학 동안 하고 싶은 일을 두 가지 이상 써 보세요.",
    pattern: { zh: "除了……以外，还……", ko: "~외에도 또 ~하다", ex: "除了汉语以外，我还会说英语。", exK: "중국어 외에 나는 영어도 할 줄 안다." },
    need: [["除了"], ["还", "也"]],
    words: [
      { h: "放假", p: "fàngjià", k: "방학하다" },
      { h: "游泳", p: "yóuyǒng", k: "수영하다" },
      { h: "打工", p: "dǎgōng", k: "아르바이트하다" },
    ],
    model: { zh: "放假以后，除了打工以外，我还想学游泳。", p: "Fàngjià yǐhòu, chúle dǎgōng yǐwài, wǒ hái xiǎng xué yóuyǒng.", k: "방학하면 아르바이트 말고도 수영을 배우고 싶다." },
    tip: "还는 주어 뒤, 동사 앞! ✗ 还我想学",
  },
  {
    id: "bigcity",
    topic: "대도시 생활",
    task: "대도시에서 사는 것의 좋은 점(또는 나쁜 점)을 써 보세요.",
    pattern: { zh: "不但……，而且……", ko: "~할 뿐만 아니라 ~하기도 하다", ex: "他不但会唱歌，而且会跳舞。", exK: "그는 노래뿐 아니라 춤도 출 줄 안다." },
    need: [["不但", "不仅"], ["而且"]],
    words: [
      { h: "交通", p: "jiāotōng", k: "교통" },
      { h: "方便", p: "fāngbiàn", k: "편리하다" },
      { h: "机会", p: "jīhuì", k: "기회" },
    ],
    model: { zh: "住在大城市不但交通方便，而且工作机会多，不过房租太贵了。", p: "Zhù zài dà chéngshì búdàn jiāotōng fāngbiàn, érqiě gōngzuò jīhuì duō, búguò fángzū tài guì le.", k: "대도시에 살면 교통이 편리할 뿐 아니라 일자리도 많지만, 집세가 너무 비싸다." },
    tip: "두 절의 주어가 같으면 不但은 주어 뒤: 他不但… / 다르면 주어 앞: 不但他…，而且我…",
  },
];

const KST = 9 * 60 * 60 * 1000;

/** 한국 시간 기준 오늘 날짜 YYYY-MM-DD */
export function kstToday(now = Date.now()): string {
  return new Date(now + KST).toISOString().slice(0, 10);
}

/** 날짜(YYYY-MM-DD) → 그날의 주제 (모두에게 같은 주제) */
export function promptFor(date: string): DailyPrompt {
  const day = Math.floor(Date.parse(`${date}T00:00:00Z`) / 86_400_000);
  const n = DAILY_PROMPTS.length;
  return DAILY_PROMPTS[((day % n) + n) % n];
}

/** 최근 n일 날짜 (오늘 포함, 최신순) */
export function recentDates(n: number, today = kstToday()): string[] {
  const base = Date.parse(`${today}T00:00:00Z`);
  return Array.from({ length: n }, (_, i) => new Date(base - i * 86_400_000).toISOString().slice(0, 10));
}

// ── 점검 ──
const HAN = /[㐀-鿿]/g;

export interface WritingCheck {
  label: string;
  ok: boolean;
  detail: string;
}

export function checkWriting(p: DailyPrompt, text: string): WritingCheck[] {
  const t = text.trim();
  const han = (t.match(HAN) ?? []).length;
  const sentences = t.split(/[。！？!?]/).filter((s) => (s.match(HAN) ?? []).length >= 3).length;
  const missing = p.need.filter((group) => !group.some((tok) => t.includes(tok)));
  const used = p.words.filter((w) => t.includes(w.h)).length;
  return [
    {
      label: "오늘의 문형",
      ok: missing.length === 0,
      detail: missing.length === 0 ? `${p.pattern.zh} 을(를) 썼어요` : `빠졌어요: ${missing.map((g) => g.join("/")).join(", ")}`,
    },
    { label: "길이", ok: han >= 15, detail: `한자 ${han}자 (15자 이상 권장)` },
    { label: "문장 수", ok: sentences >= 2, detail: `${sentences}문장 (2문장 이상 권장 — 끝에 。를 찍어요)` },
    { label: "힌트 단어", ok: used >= 1, detail: `${used}/${p.words.length}개 사용` },
  ];
}

// ── 기록 (이 기기 브라우저) ──
export interface WritingRecord {
  text: string;
  done: boolean;
  at: number;
}
const STORE = "en-daily-writing-v1";

export function loadRecords(): Record<string, WritingRecord> {
  try {
    const raw = window.localStorage.getItem(STORE);
    return raw ? (JSON.parse(raw) as Record<string, WritingRecord>) : {};
  } catch {
    return {};
  }
}

export function saveRecord(date: string, rec: WritingRecord): void {
  try {
    const all = loadRecords();
    all[date] = rec;
    window.localStorage.setItem(STORE, JSON.stringify(all));
    window.dispatchEvent(new Event("daily-writing"));
  } catch {
    /* 저장 불가(사생활 보호 모드 등) — 화면은 그대로 동작 */
  }
}
