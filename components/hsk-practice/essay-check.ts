// HSK 3.0 쓰기 자동 첨삭 (무료·규칙 기반, AI 없음)
// 1) 형식 점검: 부분마다 정한 4가지 규칙(hsk30-writing.ts 의 tips)을 글에서 찾아 ✓/✗
// 2) 문법: 사이트 공용 규칙(lib/hsk-practice/grammar-check.ts)
// 3) 어색한 표현: 학습자 작문에 자주 나오는 오타·的/得/地·중복·직역 표현 — 고칠 문장을 바로 제안
// 규칙에 걸리지 않는 오류는 잡지 못하므로 결과는 '의심'으로 보여 준다.
import { checkGrammar } from "@/lib/hsk-practice/grammar-check";
import type { AppTask, PicStory } from "./hsk30-writing";

export interface EssayIssue {
  id: string;
  level: "error" | "tip";
  title: string;
  why: string;
  fix: string;
  /** 문제 부분 */
  text: string;
  index: number;
  /** 바로 바꿀 수 있으면 바꿀 말 */
  replace?: string;
  source: "grammar" | "usage";
}
export interface TipCheck {
  tip: string;
  ok: boolean;
  note: string;
}
export interface EssayResult {
  count: number;
  enough: boolean;
  checks: TipCheck[];
  issues: EssayIssue[];
}

export const hanCount = (s: string) => (s.match(/[㐀-鿿]/g) ?? []).length;
const sentencesOf = (t: string) => (t.match(/[^。！？!?\n]+[。！？!?]?/g) ?? []).map((s) => s.trim()).filter(Boolean);
const FUNC = /[的了在是他她们一个着把被得地和也都就又很这那有我你吗呢吧啊，。、！？\s]/;

/** 힌트·요구 문장에서 핵심어(두 글자 묶음) 뽑기 */
function keyBigrams(s: string): string[] {
  const out = new Set<string>();
  const t = s.replace(/[，。、！？：；“”（）\s]/g, "|");
  for (let i = 0; i < t.length - 1; i++) {
    const b = t.slice(i, i + 2);
    if (b.includes("|") || FUNC.test(b[0]) || FUNC.test(b[1])) continue;
    out.add(b);
  }
  return [...out];
}
const firstHit = (text: string, keys: string[]) => {
  let best = -1;
  for (const k of keys) {
    const i = text.indexOf(k);
    if (i >= 0 && (best < 0 || i < best)) best = i;
  }
  return best;
};
const has = (re: RegExp, s: string) => re.test(s);
const countDistinct = (re: RegExp, s: string) => new Set(s.match(new RegExp(re.source, "g")) ?? []).size;

const TIME = /有一天|一天|那天|首先|然后|接着|后来|最后|终于|结果|第二天|到了|过了|不久|这时|当时|于是|先/;
const FEEL = /[“"「][^”"」]+[”"」]|说[:：]|心想|觉得|感到|高兴|开心|着急|紧张|难过|害怕|担心|激动|失望|后悔|满意|放心|感动|兴奋|生气|吃惊/;
const ENDING = /明白|懂得|学到|知道了|从此|以后|下次|一定要|再也|觉得|感到|终于|总之|原来|教训|道理/;

/** 그림 이야기: 장면마다 핵심어가 글에 나오는지 */
export function sceneHits(st: PicStory, text: string): boolean[] {
  return st.p.map((x) => firstHit(text, keyBigrams(x[1])) >= 0);
}
/** 문제 문장의 핵심어(주제 제목 “…”이 있으면 그것) 중 글에 나온 것 */
export function topicHits(prompt: string, text: string): { keys: string[]; hit: string[] } {
  const title = prompt.match(/[“"「]([^”"」]{2,16})[”"」]/)?.[1];
  const keys = keyBigrams(title ?? prompt.split(/请/)[0]);
  return { keys, hit: keys.filter((k) => text.includes(k)) };
}

function tipChecks(lv: "5" | "6", part: 0 | 1, item: PicStory | AppTask | string, text: string, tips: string[]): TipCheck[] {
  const ss = sentencesOf(text);
  const first = ss[0] ?? "";
  const last = ss[ss.length - 1] ?? "";
  const res: [boolean, string][] = [];
  if (lv === "5" && part === 0) {
    const st = item as PicStory;
    // 장면마다 핵심어가 앞 장면 뒤에서 나오는지(같은 말이 여러 장면에 있어도 순서대로 찾음)
    let prev = 0;
    let ordered = true;
    const missing: number[] = [];
    st.p.forEach((x, i) => {
      const keys = keyBigrams(x[1]);
      let at = -1;
      for (const k of keys) {
        const j = text.indexOf(k, prev);
        if (j >= 0 && (at < 0 || j < at)) at = j;
      }
      if (at >= 0) prev = at;
      else if (firstHit(text, keys) >= 0) ordered = false;
      else missing.push(i + 1);
    });
    res.push([missing.length <= 1 && ordered && ss.length >= 4, missing.length ? `그림 ${missing.join("·")}번 장면이 글에서 잘 안 보여요.` : ordered ? (ss.length >= 4 ? "네 장면이 순서대로 들어 있어요." : "문장을 4개 이상으로 나눠 장면마다 써 보세요.") : "장면 순서가 그림과 달라요."]);
    const n = countDistinct(TIME, text);
    res.push([n >= 2, n >= 2 ? `시간 표현 ${n}개를 썼어요.` : "一天 / 后来 / 最后 같은 시간 표현을 2개 이상 넣어 보세요."]);
    res.push([has(FEEL, text), has(FEEL, text) ? "인물의 마음·말이 들어 있어요." : "인물이 한 말(“…”)이나 마음(着急、高兴…)을 한 줄 넣어 보세요."]);
    res.push([has(ENDING, last), has(ENDING, last) ? "마지막 문장에서 느낌·교훈으로 끝맺었어요." : "마지막 문장에 느낌이나 교훈(他明白了… / 从此以后…)을 넣어 보세요."]);
  } else if (lv === "5") {
    res.push([has(/我|记得|有一次|曾经|那年|去年|小时候/, first), has(/我|记得|有一次|曾经|那年|去年|小时候/, first) ? "첫 문장에서 어떤 경험인지 밝혔어요." : "첫 문장에 '我曾经…' '记得有一次…'처럼 경험을 바로 밝혀 보세요."]);
    const t = has(/去年|前年|今年|上个?月|那年|那天|小时候|高中|大学|初中|\d+年|[一二三四五六七八九十]+年级|暑假|寒假|周末|那时/, text);
    const pl = has(/在[^，。]{1,10}(里|上|中|时)|去了?[^，。]{1,6}/, text);
    res.push([t && pl, t && pl ? "언제·어디서가 구체적으로 나와요." : !t ? "'去年暑假' '大学一年级的时候'처럼 때를 구체적으로 써 보세요." : "'在…' '去了…'처럼 장소를 넣어 보세요."]);
    res.push([has(/感到|觉得|心情|紧张|高兴|开心|难过|害怕|激动|失望|后悔|感动|兴奋|担心|着急/, text), has(/感到|觉得|心情|紧张|高兴|开心|难过|害怕|激动|失望|后悔|感动|兴奋|担心|着急/, text) ? "그때의 느낌이 들어 있어요." : "'我很紧张' '我感到…'처럼 그때 느낌을 써 보세요."]);
    const end = /这次经历|让我|我明白|我懂得|学到|总之|从此|以后|这件事/;
    res.push([has(end, last), has(end, last) ? "마지막에 얻은 것을 정리했어요." : "마지막에 '这次经历让我明白了…'처럼 정리해 보세요."]);
  } else if (part === 0) {
    const ap = item as AppTask;
    const head = text.slice(0, 30);
    const form = (head.includes(ap.t.slice(0, 2)) || has(/尊敬的|各位|亲爱的|您好/, head)) && has(/\d+月\d+日|年[^，。]{0,4}月|日期|敬上|此致|联系人|[：:]\s*$/m, text);
    res.push([form, form ? "제목·인사와 날짜·서명 같은 형식이 있어요." : `첫 줄에 제목(${ap.t})이나 인사(尊敬的…)를, 끝에 이름·날짜를 넣어 보세요.`]);
    const cov = ap.r.map((r) => firstHit(text, keyBigrams(r)) >= 0);
    const miss = ap.r.filter((_, i) => !cov[i]);
    res.push([miss.length === 0, miss.length ? `빠진 내용: ${miss.join(" / ")}` : "요구 사항 3가지가 모두 들어 있어요."]);
    const pol = countDistinct(/欢迎|敬请|请|希望|如有|感谢|谢谢|麻烦|恳请|期待|您/, text);
    res.push([pol >= 2, pol >= 2 ? "정중한 표현을 썼어요." : "欢迎 / 敬请 / 如有意向，请… 같은 정중한 표현을 더 써 보세요."]);
    res.push([has(/电话|联系|微信|邮箱|\d{6,}|截止|之前|日期|地址|时间/, text), has(/电话|联系|微信|邮箱|\d{6,}|截止|之前|日期|地址|时间/, text) ? "연락처·기한 같은 정보가 있어요." : "연락처나 마감 날짜를 넣어 끝맺어 보세요."]);
  } else {
    const st = /我认为|我觉得|在我看来|我同意|我不同意|我支持|我反对|我的观点|我更认同/;
    res.push([has(st, first), has(st, first) ? "첫 문장에서 입장을 밝혔어요." : "첫 문장에 '我认为…'처럼 입장을 분명히 써 보세요."]);
    const c = countDistinct(/首先|其次|再次|此外|另外|第一|第二|一方面|另一方面|比如|例如|最后/, text);
    res.push([c >= 2, c >= 2 ? `근거 연결어 ${c}개를 썼어요.` : "首先 / 其次 / 此外로 근거를 2~3개 나눠 써 보세요."]);
    const ok3 = has(/虽然|尽管|有人认为|有人说|当然|固然|也有人/, text) && has(/但|然而|可是|不过/, text);
    res.push([ok3, ok3 ? "반대 의견을 언급하고 반박했어요." : "'虽然有人认为…，但是…'로 반대 의견을 한 번 다뤄 보세요."]);
    res.push([has(/总之|综上所述|总而言之|因此|所以|由此可见|我认为/, last), has(/总之|综上所述|总而言之|因此|所以|由此可见|我认为/, last) ? "마지막에 입장을 다시 정리했어요." : "마지막 문장을 '总之…' '综上所述…'로 정리해 보세요."]);
  }
  return tips.map((tip, i) => ({ tip, ok: res[i]?.[0] ?? false, note: res[i]?.[1] ?? "" }));
}

interface UsageRule {
  id: string;
  title: string;
  re: RegExp;
  why: string;
  fix: string;
  level: "error" | "tip";
  rep?: (m: RegExpExecArray) => string;
}
/** 자주 섞이는 번체자 → 간체자 */
const TRAD: Record<string, string> = {"們":"们","這":"这","個":"个","來":"来","時":"时","說":"说","學":"学","會":"会","為":"为","對":"对","過":"过","還":"还","與":"与","後":"后","開":"开","關":"关","見":"见","問":"问","題":"题","國":"国","愛":"爱","書":"书","車":"车","東":"东","長":"长","門":"门","間":"间","現":"现","發":"发","經":"经","點":"点","讓":"让","給":"给","從":"从","認":"认","識":"识","覺":"觉","習":"习","歡":"欢","樂":"乐","謝":"谢","請":"请","頭":"头","話":"话","電":"电","腦":"脑","買":"买","賣":"卖","錢":"钱","飯":"饭","館":"馆","媽":"妈","爺":"爷","師":"师","張":"张","機":"机","場":"场","歲":"岁","興":"兴","氣":"气","錯":"错","難":"难","幫":"帮","邊":"边","遠":"远","運":"运","動":"动","準":"准","備":"备","實":"实","際":"际","驗":"验","歷":"历","戰":"战","勝":"胜","獲":"获","獎":"奖","績":"绩","寫":"写","讀":"读","聽":"听","員":"员","隊":"队","樣":"样","華":"华","傘":"伞","憶":"忆","傷":"伤","綠":"绿","紅":"红","熱":"热","嗎":"吗","麼":"么","處":"处","總":"总","結":"结","業":"业","專":"专","傳":"传","應":"应","該":"该","種":"种","裡":"里","剛":"刚","雖":"虽","歸":"归","決":"决","標":"标","計":"计","劃":"划","練":"练","鏡":"镜","臺":"台","獨":"独","變":"变","舊":"旧","漢":"汉","語":"语","試":"试","優":"优","確":"确","輕":"轻","選":"选","擇":"择","讚":"赞","腳":"脚","紙":"纸","條":"条","飲":"饮","鐘":"钟","錶":"表","視":"视","聞":"闻","號":"号","鄰":"邻"};
const HALF: Record<string, string> = { ",": "，", ".": "。", "?": "？", "!": "！", ";": "；", ":": "：" };
const USAGE: UsageRule[] = [
  { id: "punc-half", title: "문장부호 · 반각", re: /(?<=[㐀-鿿])\s*[,.?!;:](?![0-9])/g, why: "중국어 글에서는 전각 부호를 써요. 마침표는 동그라미(。)예요.", fix: "， 。 ？ ！", level: "error", rep: (m) => HALF[m[0].trim()] ?? m[0] },
  { id: "trad", title: "번체자 섞임", re: /[們這個來時說學會為對過還與後開關見問題國愛書車東長門間現發經點讓給從認識覺習歡樂謝請頭話電腦買賣錢飯館媽爺師張機場歲興氣錯難幫邊遠運動準備實際驗歷戰勝獲獎績寫讀聽員隊樣華傘憶傷綠紅熱嗎麼處總結業專傳應該種裡剛雖歸決標計劃練鏡臺獨變舊漢語試優確輕選擇讚腳紙條飲鐘錶視聞號鄰]/g, why: "HSK 쓰기는 간체자로 써야 해요. 번체자가 섞이면 표기 규범에서 감점돼요.", fix: "간체자로", level: "error", rep: (m) => TRAD[m[0]] ?? m[0] },
  { id: "typo-shihou", title: "오타 · 时候", re: /时侯/g, why: "'때'는 时候(hòu)예요. 侯는 다른 글자예요.", fix: "时候", level: "error", rep: () => "时候" },
  { id: "typo-yijing", title: "오타 · 已经", re: /以经/g, why: "'이미'는 已经이에요.", fix: "已经", level: "error", rep: () => "已经" },
  { id: "typo-yinggai", title: "오타 · 应该", re: /因该/g, why: "'마땅히'는 应该예요.", fix: "应该", level: "error", rep: () => "应该" },
  { id: "typo-zuoye", title: "오타 · 作业", re: /做业/g, why: "'숙제'는 作业예요.", fix: "作业", level: "error", rep: () => "作业" },
  { id: "typo-xiang", title: "오타 · 像…一样", re: /象(?=[^，。！？]{1,12}一样)/g, why: "'~처럼'은 像…一样이에요.", fix: "像", level: "error", rep: () => "像" },
  {
    id: "de-complement",
    title: "的 → 得 (정도보어)",
    re: /(说|跑|写|做|唱|学|吃|睡|来|走|长|考|过|玩|练|讲|干|画|听|看|起|准备|打扫|回答)的(很|非常|特别|太|真|不错|好极|越来越|比较|有点儿)/g,
    why: "동사 뒤에서 정도·결과를 말할 때는 得를 써요.",
    fix: "동사 + 得 + 형용사",
    level: "error",
    rep: (m) => `${m[1]}得${m[2]}`,
  },
  {
    id: "de-adverbial",
    title: "的 → 地 (부사어)",
    re: /(认真|努力|高兴|开心|慢慢|仔细|耐心|大声|小心|安静|热情|紧张|飞快|拼命|开开心心|高高兴兴|平平安安|偷偷|默默)的(学习|工作|说|走|看|写|做|跑|听|吃|笑|回答|准备|练习|帮助|问|离开|到达|回家|点头)/g,
    why: "동사를 꾸밀 때(어떻게 ~하다)는 地를 써요.",
    fix: "형용사 + 地 + 동사",
    level: "error",
    rep: (m) => `${m[1]}地${m[2]}`,
  },
  { id: "dup-de", title: "같은 말 반복", re: /([一-鿿]{2})的\1/g, why: "같은 말이 的를 사이에 두고 두 번 나와요.", fix: "하나만 남겨요", level: "tip", rep: (m) => m[1] },
  { id: "daole-shihou", title: "…的时候", re: /到了([一-鿿]{1,4}?)(?<!的)时候/g, why: "'~할 때'는 명사 뒤에 的时候를 붙여요. 아침이 되자는 到了早上 / 第二天早上이 더 자연스러워요.", fix: "到了早上 / 第二天早上", level: "tip", rep: (m) => `到了${m[1]}` },
  { id: "baifen", title: "만점 표현", re: /得到了?百分之百/g, why: "시험 점수 100점은 百分之百(백 퍼센트)가 아니라 满分·一百分이라고 해요.", fix: "考了满分 / 考了一百分", level: "tip", rep: () => "考了满分" },
  { id: "meishi", title: "아무 일 없었던 것처럼", re: /像没有?事发生过?一样/g, why: "'아무 일도 없었던 것처럼'은 像什么事都没发生过一样이 자연스러워요.", fix: "像什么事都没发生过一样", level: "tip", rep: () => "像什么事都没发生过一样" },
  { id: "zai-kaoshi", title: "在 + 시험 (어색)", re: /在考试(?=[，,])/g, why: "'시험에서'는 在考试中 / 考试时처럼 써요.", fix: "在考试中", level: "tip", rep: () => "在考试中" },
  { id: "ko-hanja", title: "한국식 한자어", re: /病院|映画|自动车|便所|运动靴|约束(?=[了吧吗，。])/g, why: "한국어 한자어를 그대로 옮긴 말이에요. 중국어로는 다른 단어를 써요.", fix: "医院 / 电影 / 汽车 / 厕所 / 运动鞋 / 约好", level: "error", rep: (m) => ({ 病院: "医院", 映画: "电影", 自动车: "汽车", 便所: "厕所", 运动靴: "运动鞋", 约束: "约好" } as Record<string, string>)[m[0]] ?? m[0] },
  { id: "de-jin", title: "得紧 (어색)", re: /[\u4e00-\u9fff]{1,3}他?得紧/g, why: "'~得紧'은 '몹시 ~하다'는 구어·방언 표현이라 작문에서는 어색해요. 빨리 깨웠다면 及时·赶紧을 써요.", fix: "及时叫醒了他 / 赶紧叫醒他", level: "tip" },
  { id: "rank-verb", title: "동사 빠짐 · 等수", re: /(而且|还|并且|又)(全班|全校|全年级|全系)第([一二三四五六七八九十])名/g, why: "'~등을 했다'는 동사가 필요해요: 考了 / 得了.", fix: "而且考了全班第一名", level: "error", rep: (m) => `${m[1]}考了${m[2]}第${m[3]}名` },
  { id: "geng-hen", title: "更 + 很", re: /更很|很更/g, why: "更와 很은 함께 쓰지 않아요.", fix: "更", level: "error", rep: () => "更" },
  { id: "fei-chang-hen", title: "정도부사 겹침", re: /(非常很|很非常|特别很|很特别地)/g, why: "정도부사를 두 번 겹쳐 쓰지 않아요.", fix: "하나만", level: "error", rep: (m) => (m[1].startsWith("很") ? m[1].slice(1, 3) : m[1].slice(0, 2)) },
];

export function checkEssay(
  lv: "5" | "6",
  part: 0 | 1,
  item: PicStory | AppTask | string,
  text: string,
  target: number,
  tips: string[],
): EssayResult {
  const issues: EssayIssue[] = [];
  for (const h of checkGrammar(text)) {
    issues.push({ id: h.rule.id, level: h.rule.level, title: h.rule.title, why: h.rule.why, fix: h.rule.fix, text: h.text, index: h.index, source: "grammar" });
  }
  for (const r of USAGE) {
    const re = new RegExp(r.re.source, r.re.flags);
    let m: RegExpExecArray | null;
    while ((m = re.exec(text))) {
      if (!m[0]) {
        re.lastIndex++;
        continue;
      }
      issues.push({ id: r.id, level: r.level, title: r.title, why: r.why, fix: r.fix, text: m[0], index: m.index, replace: r.rep?.(m), source: "usage" });
    }
  }
  // 반각 부호는 punc-half(바로 고치기)로만 — 공용 문법 규칙의 같은 지적은 뺀다
  const half = issues.filter((x) => x.id === "punc-half").map((x) => x.index);
  for (let k = issues.length - 1; k >= 0; k--) {
    const x = issues[k];
    if (x.id === "punct" && half.some((h) => h >= x.index && h < x.index + x.text.length)) issues.splice(k, 1);
  }
  // 긴 문장
  let at = 0;
  for (const s of text.split(/(?<=[。！？!?])/)) {
    if (hanCount(s) > 60) {
      const t = s.trim();
      issues.push({ id: "long", level: "tip", title: "문장이 너무 길어요", why: `한 문장에 한자가 ${hanCount(s)}자예요. 시험에서는 읽기 쉬운 짧은 문장이 점수에 유리해요.`, fix: "쉼표 자리에서 마침표로 나눠 보세요", text: t.slice(0, 18) + "…", index: at + s.indexOf(t), source: "usage" });
    }
    at += s.length;
  }
  // 같은 위치 중복 제거, 위치순
  const seen = new Set<string>();
  const uniq = issues
    .filter((x) => {
      const k = `${x.index}:${x.text}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .sort((a, b) => a.index - b.index);
  const count = hanCount(text);
  return { count, enough: count >= target, checks: tipChecks(lv, part, item, text, tips), issues: uniq };
}

/** 첨삭을 반영한 문장(바꿀 말이 있는 것만, 뒤에서부터 적용) */
export function applyAll(text: string, issues: EssayIssue[]): string {
  let out = text;
  [...issues]
    .filter((x) => x.replace !== undefined && out.slice(x.index, x.index + x.text.length) === x.text)
    .sort((a, b) => b.index - a.index)
    .forEach((x) => {
      out = out.slice(0, x.index) + x.replace + out.slice(x.index + x.text.length);
    });
  return out;
}
