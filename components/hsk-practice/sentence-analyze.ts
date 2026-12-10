// HSK 3.0 작문 문장 하나 자세히 보기 — 규칙 기반(무료, AI 없음).
// 낱말 급수(HSK 3.0 단어표) · 쓰인 문형 · 짝이 맞아야 하는 접속 표현 · 반복·길이 · 같은 문장의 첨삭 결과 ·
// 급수에 맞는 표현 바꾸기 제안을 한 번에 보여 준다. 규칙에 없는 어색함은 못 잡으므로 '의심'으로 보여 준다.
import type { EssayIssue } from "./essay-check";

/** 낱말 → HSK 3.0 급수(1~6, 7 = 7~9급) */
export type LevelDict = Map<string, number>;

export function buildLevelDict(json: { lv: Record<string, string> }): LevelDict {
  const m: LevelDict = new Map();
  for (const [lv, words] of Object.entries(json.lv)) for (const w of words.split("|")) if (w && !m.has(w)) m.set(w, Number(lv));
  return m;
}

export interface Token {
  w: string;
  /** 문장 안 위치 */
  at: number;
  /** 단어표 급수(없으면 null — 한 글자 기능어·이름 등) */
  lv: number | null;
}

const HAN = /[㐀-鿿]/;
const MAXW = 4;

/** 앞에서부터 가장 긴 낱말로 자르기 */
function fmm(s: string, dict: LevelDict): Token[] {
  const out: Token[] = [];
  let i = 0;
  while (i < s.length) {
    if (!HAN.test(s[i])) {
      i++;
      continue;
    }
    let L = Math.min(MAXW, s.length - i);
    while (L > 1 && !dict.has(s.slice(i, i + L))) L--;
    const w = s.slice(i, i + L);
    out.push({ w, at: i, lv: dict.get(w) ?? null });
    i += L;
  }
  return out;
}

/** 뒤에서부터 가장 긴 낱말로 자르기 */
function bmm(s: string, dict: LevelDict): Token[] {
  const out: Token[] = [];
  let j = s.length;
  while (j > 0) {
    if (!HAN.test(s[j - 1])) {
      j--;
      continue;
    }
    let L = Math.min(MAXW, j);
    while (L > 1 && !dict.has(s.slice(j - L, j))) L--;
    const w = s.slice(j - L, j);
    out.unshift({ w, at: j - L, lv: dict.get(w) ?? null });
    j -= L;
  }
  return out;
}

/** 양방향 최대 일치 — 조각이 적은 쪽, 같으면 한 글자 조각이 적은 쪽, 그래도 같으면 뒤에서 자른 쪽 */
export function segment(s: string, dict: LevelDict): { tokens: Token[]; sure: Set<string> } {
  const f = fmm(s, dict);
  const b = bmm(s, dict);
  const singles = (t: Token[]) => t.filter((x) => x.w.length === 1).length;
  const pick = f.length !== b.length ? (f.length < b.length ? f : b) : singles(f) < singles(b) ? f : b;
  const fk = new Set(f.map((t) => `${t.at}:${t.w}`));
  // 앞뒤 자르기가 똑같이 낸 낱말만 '확실한 낱말'(급수 초과 표시는 이것만)
  const sure = new Set(b.map((t) => `${t.at}:${t.w}`).filter((k) => fk.has(k)));
  return { tokens: pick, sure };
}

export interface SentenceCheck {
  level: "error" | "tip";
  title: string;
  why: string;
  fix: string;
}

export interface Pattern {
  name: string;
  ko: string;
}

export interface Upgrade {
  from: string;
  to: string[];
  note: string;
  /** 글 전체에서 from 의 위치(바로 바꾸기용) */
  index: number;
}

export interface SentenceReport {
  text: string;
  /** 글 전체에서의 시작 위치 */
  at: number;
  chars: number;
  tokens: Token[];
  dist: { low: number; five: number; six: number; high: number };
  /** 목표 급수 낱말(5급 글이면 5급 낱말) */
  targetWords: string[];
  /** 목표 급수보다 높은 낱말(앞뒤 자르기가 일치한 것만) */
  overWords: { w: string; lv: number }[];
  patterns: Pattern[];
  checks: SentenceCheck[];
  /** 이 문장 범위에 걸린 기존 첨삭(문법·어색한 표현) */
  issues: EssayIssue[];
  upgrades: Upgrade[];
  verdict: "ok" | "tip" | "error";
}

/** 문장 단위로 나누기(첨삭과 같은 기준) */
export function splitSentences(text: string): { s: string; at: number }[] {
  const out: { s: string; at: number }[] = [];
  const re = /[^。！？!?\n]+[。！？!?]?/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) if (m[0].trim()) out.push({ s: m[0], at: m.index });
  return out;
}

/* ── 쓰인 문형 ── */
const PATTERNS: { name: string; ko: string; re: RegExp }[] = [
  { name: "把자문", ko: "대상을 앞으로 — 把 + 대상 + 동사 + 결과", re: /把/ },
  { name: "被자문", ko: "피동 — 被 + 행위자 + 동사 + 결과", re: /被/ },
  { name: "比 비교문", ko: "A 比 B + 형용사(+ 多了·一点儿)", re: /比(?!如|较|赛|例)/ },
  { name: "是…的", ko: "이미 일어난 일의 시간·장소·방식 강조", re: /是[^，。！？]{1,12}的[。！？]?$/ },
  { name: "정도보어", ko: "동사 + 得 + 정도", re: /得(很|非常|特别|太|真|好|不|十分|越来越)/ },
  { name: "越…越", ko: "~할수록 더 ~", re: /越(?!来越)[^，。！？]{0,8}越/ },
  { name: "连…都/也", ko: "~조차도", re: /连(?!续|忙|接|同)[^，。！？]{1,10}(都|也)/ },
  { name: "一…就", ko: "~하자마자", re: /一[^，。！？]{1,6}就/ },
  { name: "虽然…但是", ko: "양보", re: /虽然[^。！？]*(但|可是|却|不过)/ },
  { name: "因为…所以", ko: "원인·결과", re: /因为[^。！？]*所以/ },
  { name: "不但…而且", ko: "점층", re: /不但[^。！？]*(而且|还|也)/ },
  { name: "只要…就", ko: "충분조건", re: /只要[^。！？]*就/ },
  { name: "只有…才", ko: "필요조건", re: /只有[^。！？]*才/ },
  { name: "即使…也", ko: "가정 양보", re: /(即使|哪怕)[^。！？]*也/ },
  { name: "无论…都", ko: "조건 무관", re: /(无论|不管)[^。！？]*(都|也)/ },
  { name: "除了…以外", ko: "제외·추가", re: /除了[^。！？]*(以外|之外)/ },
  { name: "一边…一边", ko: "동시 동작", re: /一边[^。！？]*一边/ },
  { name: "如果…就", ko: "가정", re: /(如果|要是)[^。！？]*就/ },
];

/* ── 짝 표현(grammar-check 의 虽然·不但·除了 짝 규칙과 겹치지 않게) ── */
interface PairRule {
  title: string;
  test: (s: string) => boolean;
  why: string;
  fix: string;
  level: "error" | "tip";
}
const clauseStart = (s: string, w: string) => new RegExp(`(^|[，,；;：:])\\s*${w}`).test(s);
const PAIRS: PairRule[] = [
  { title: "只要…就", level: "tip", test: (s) => /只要/.test(s) && !/只要[^。！？]*(就|都|总)/.test(s), why: "只要(~하기만 하면)는 뒤 절에 就를 함께 써야 자연스러워요.", fix: "只要你坚持，就一定能成功。" },
  { title: "只要…才 섞임", level: "error", test: (s) => /只要[^。！？]*才/.test(s) && !/只要[^。！？]*就/.test(s), why: "只要는 就와, 只有는 才와 짝이에요. 只要…才는 섞인 표현이에요.", fix: "只要…就… 또는 只有…才…로 맞춰요." },
  { title: "只有…才", level: "tip", test: (s) => clauseStart(s, "只有") && !/只有[^。！？]*(才|就)/.test(s) && !/只有[一二两三四五六七八九十几\d]/.test(s), why: "절 앞의 只有(~해야만)는 뒤에 才가 와야 해요.", fix: "只有努力学习，才能通过考试。" },
  { title: "只有…就 섞임", level: "error", test: (s) => clauseStart(s, "只有") && /只有[^。！？]*就/.test(s) && !/只有[^。！？]*才/.test(s), why: "只有(필요조건)는 才와 짝이에요. 就는 只要와 짝이에요.", fix: "只有…才… 로 바꿔요." },
  { title: "即使/哪怕…也", level: "tip", test: (s) => /(即使|哪怕)/.test(s) && !/(即使|哪怕)[^。！？]*(也|都|还)/.test(s), why: "即使·哪怕(설령 ~하더라도)는 뒤 절에 也가 와야 해요.", fix: "即使下雨，我们也要去。" },
  { title: "无论/不管…都", level: "tip", test: (s) => /(无论|不管)/.test(s) && !/(无论|不管)[^。！？]*(都|也|总|始终)/.test(s), why: "无论·不管 뒤 절에는 都·也가 와야 해요.", fix: "无论多忙，他都坚持运动。" },
  { title: "无论/不管 뒤 의문 표현", level: "tip", test: (s) => /(无论|不管)/.test(s) && !/(无论|不管)[^，。！？]*(什么|谁|怎么|怎样|多|哪|还是|是否|与否|不)/.test(s), why: "无论·不管 뒤에는 什么·谁·多·还是 같은 '선택·의문' 표현이 와야 해요.", fix: "不管天气怎么样 / 无论是大人还是孩子" },
  { title: "连…都/也", level: "tip", test: (s) => /连(?!续|忙|接|同|锁)/.test(s) && !/连(?!续|忙|接|同|锁)[^。！？]*(都|也)/.test(s), why: "连(~조차)은 뒤에 都·也가 와야 해요.", fix: "他连一句话都没说。" },
  { title: "一边…一边", level: "tip", test: (s) => (s.match(/一边/g) ?? []).length === 1 && !/一边儿/.test(s), why: "一边은 두 번 써서 두 동작을 나란히 놓아요.", fix: "他一边听音乐，一边写作业。" },
  { title: "越…越", level: "tip", test: (s) => /越(?!来越|南|过|野)/.test(s) && (s.replace(/越来越/g, "").match(/越/g) ?? []).length === 1, why: "'~할수록 더'는 越…越…로 두 번 써요(또는 越来越).", fix: "雨越下越大。" },
  { title: "与其…不如", level: "tip", test: (s) => /与其/.test(s) && !/与其[^。！？]*(不如|宁可)/.test(s), why: "与其 뒤에는 不如가 와야 해요.", fix: "与其在家生气，不如出去走走。" },
  { title: "之所以…是因为", level: "tip", test: (s) => /之所以/.test(s) && !/之所以[^。！？]*(是因为|是由于)/.test(s), why: "之所以(~한 까닭은)는 뒤에 是因为가 와요.", fix: "我之所以喜欢他，是因为他很诚实。" },
  { title: "既…又/也", level: "tip", test: (s) => /既(?!然)/.test(s) && !/既(?!然)[^。！？]*(又|也)/.test(s), why: "既(~할 뿐 아니라)는 又·也와 짝이에요.", fix: "她既聪明又努力。" },
  { title: "既然…就", level: "tip", test: (s) => /既然/.test(s) && !/既然[^。！？]*(就|那|还|也)/.test(s), why: "既然(기왕 ~한 이상)은 뒤 절에 就·那么가 와요.", fix: "既然来了，就多待一会儿吧。" },
];

/* ── 표현 바꾸기 제안(목표 급수 안에서 한 단계 높은 말) ── */
const UPGRADES: { from: string; to: string[]; note: string }[] = [
  { from: "很多", to: ["许多", "大量"], note: "大量은 양이 아주 많을 때(大量的时间)." },
  { from: "非常", to: ["十分", "格外"], note: "格外는 '평소보다 유난히'." },
  { from: "然后", to: ["接着", "随后", "后来"], note: "然后가 반복되면 이어지는 말을 바꿔 보세요." },
  { from: "但是", to: ["不过", "然而"], note: "然而은 글말 느낌이 강해요." },
  { from: "因为", to: ["由于"], note: "由于는 글에서 원인을 밝힐 때 자주 써요." },
  { from: "所以", to: ["因此", "于是"], note: "于是는 '그래서 (바로) ~했다'처럼 이어진 행동." },
  { from: "觉得", to: ["认为", "感到"], note: "认为는 의견, 感到는 느낌." },
  { from: "知道", to: ["了解", "明白"], note: "了解는 '자세히 알다', 明白는 '이해하다'." },
  { from: "马上", to: ["立刻", "立即"], note: "立刻·立即는 글에서 더 자주 써요." },
  { from: "一直", to: ["始终", "一向"], note: "始终은 '처음부터 끝까지'." },
  { from: "常常", to: ["经常", "往往"], note: "往往은 '대체로 그런 경향'일 때." },
  { from: "有名", to: ["著名"], note: "著名은 글말." },
  { from: "一起", to: ["共同"], note: "共同은 '함께 (목표를) ~하다'." },
  { from: "很高兴", to: ["十分开心", "兴奋"], note: "兴奋은 '들뜨다·흥분되다'." },
  { from: "很难过", to: ["伤心", "难受"], note: "伤心은 마음이 아플 때." },
  { from: "漂亮", to: ["美丽"], note: "美丽는 풍경·사람 모두 글에서 자주 써요." },
  { from: "重要", to: ["关键"], note: "关键은 '가장 핵심적인'." },
  { from: "想", to: ["打算", "希望"], note: "계획이면 打算, 바람이면 希望." },
  { from: "很好", to: ["不错", "出色"], note: "出色는 '뛰어나다'(성과·실력)." },
  { from: "好看", to: ["美丽", "精彩"], note: "공연·경기·글은 精彩." },
  { from: "高兴", to: ["愉快", "开心"], note: "愉快는 시간·분위기가 즐거울 때." },
  { from: "认真", to: ["仔细", "用心"], note: "仔细는 '꼼꼼히'." },
  { from: "帮", to: ["帮助", "协助"], note: "글에서는 帮助가 더 완전한 표현." },
  { from: "突然", to: ["忽然"], note: "비슷한 뜻 — 반복될 때 바꿔 써요." },
  { from: "开始", to: ["起初", "一开始"], note: "'처음에는'이면 起初." },
  { from: "最后", to: ["终于", "最终"], note: "기다리던 일이 이루어지면 终于." },
  { from: "很累", to: ["疲劳", "辛苦"], note: "辛苦는 '고생스럽다'." },
  { from: "很忙", to: ["忙碌"], note: "忙碌는 글말(忙碌的一天)." },
  { from: "变好", to: ["改善", "提高"], note: "상황은 改善, 수준·능력은 提高." },
  { from: "看到", to: ["发现", "注意到"], note: "새로 알게 됐으면 发现." },
  { from: "做", to: ["完成", "进行"], note: "일·과제를 끝냈으면 完成." },
  { from: "问题", to: ["困难"], note: "어려움이면 困难 — 질문이면 그대로 두세요." },
  { from: "想到", to: ["意识到", "想起"], note: "'깨닫다'면 意识到, '떠올리다'면 想起." },
];

const count = (s: string, re: RegExp) => (s.match(re) ?? []).length;

export function analyzeSentence(
  text: string,
  at: number,
  targetLv: number,
  dict: LevelDict,
  allIssues: EssayIssue[] = [],
): SentenceReport {
  const body = text.trim();
  const { tokens, sure } = segment(body, dict);
  const dist = { low: 0, five: 0, six: 0, high: 0 };
  const targetWords: string[] = [];
  const overWords: { w: string; lv: number }[] = [];
  for (const t of tokens) {
    if (t.lv == null) continue;
    if (t.lv <= 4) dist.low++;
    else if (t.lv === 5) dist.five++;
    else if (t.lv === 6) dist.six++;
    else dist.high++;
    if (t.lv === targetLv && t.w.length > 1 && !targetWords.includes(t.w)) targetWords.push(t.w);
    if (t.lv > targetLv && t.w.length > 1 && sure.has(`${t.at}:${t.w}`) && !overWords.some((o) => o.w === t.w)) overWords.push({ w: t.w, lv: t.lv });
  }

  const patterns = PATTERNS.filter((p) => p.re.test(body.replace(/[。！？!?]$/, ""))).map(({ name, ko }) => ({ name, ko }));

  const checks: SentenceCheck[] = [];
  for (const p of PAIRS) if (p.test(body)) checks.push({ level: p.level, title: p.title, why: p.why, fix: p.fix });

  const chars = count(body, /[㐀-鿿]/g);
  const commas = count(body, /[，,]/g);
  if (chars > 55 && commas >= 4)
    checks.push({ level: "tip", title: "문장이 길어요", why: `한 문장에 ${chars}자·쉼표 ${commas}개예요. 읽는 사람이 주어와 동작을 놓치기 쉬워요.`, fix: "쉼표 사이 내용이 바뀌는 곳에서 。로 끊어 두 문장으로 나눠 보세요." });
  if (chars > 0 && chars < 6 && !/[“"]/.test(body))
    checks.push({ level: "tip", title: "문장이 아주 짧아요", why: "짧은 문장이 이어지면 글이 끊겨 보여요.", fix: "앞뒤 문장과 因为·所以·于是 등으로 이어 보세요." });
  if (count(body, /了/g) >= 3)
    checks.push({ level: "tip", title: "了가 많아요", why: "동작마다 了를 붙이면 어색해요. 이어지는 동작의 완료는 마지막에 한 번이면 충분해요.", fix: "我吃了饭，洗了碗，看了书了 → 我吃完饭，洗好碗，又看了一会儿书。" });
  if (count(body, /的/g) >= 4)
    checks.push({ level: "tip", title: "的가 많아요", why: "的가 겹치면 수식이 길어져 읽기 어려워요.", fix: "꾸밈말 하나를 빼거나 따로 문장으로 풀어 보세요." });
  if (count(body, /很/g) >= 3)
    checks.push({ level: "tip", title: "很이 많아요", why: "很만 반복하면 표현이 단조로워요.", fix: "十分·特别·格外로 바꾸거나 정도보어(…得很)를 써 보세요." });
  if (count(body, /然后/g) >= 2)
    checks.push({ level: "tip", title: "然后 반복", why: "같은 연결어가 반복되면 단조로워요.", fix: "接着·随后·后来·于是로 바꿔 보세요." });
  const clauses = body.split(/[，,；;]/);
  if (clauses.filter((c) => /^\s*我(?!们)/.test(c)).length >= 3)
    checks.push({ level: "tip", title: "주어 我 반복", why: "한 문장의 여러 절이 모두 我로 시작해요. 같은 주어는 첫 절에만 써도 돼요.", fix: "我早上起床，然后我吃饭 → 我早上起床后，先吃了早饭。" });
  const seen = new Map<string, number>();
  tokens.forEach((t) => t.w.length > 1 && seen.set(t.w, (seen.get(t.w) ?? 0) + 1));
  const rep = [...seen].filter(([, n]) => n >= 3).map(([w]) => w);
  if (rep.length) checks.push({ level: "tip", title: "같은 낱말 반복", why: `${rep.join("·")}이(가) 한 문장에 세 번 이상 나와요.`, fix: "대명사(这·它)로 받거나 비슷한 말로 바꿔 보세요." });

  const end = at + text.length;
  const issues = allIssues.filter((i) => i.index >= at && i.index < end);

  const upgrades: Upgrade[] = [];
  const words = new Set(tokens.map((t) => t.w));
  for (const u of UPGRADES) {
    // 낱말 단위로만(之所以 속 所以 같은 것은 빼고). 很高兴처럼 很+형용사는 문장에 그대로 있으면
    if (!(words.has(u.from) || (u.from.startsWith("很") && body.includes(u.from)))) continue;
    const base = dict.get(u.from) ?? 1;
    const to = u.to.filter((w) => {
      const l = dict.get(w);
      return l != null && l <= targetLv && l >= base && !body.includes(w);
    });
    const off = text.indexOf(u.from);
    if (to.length && off >= 0) upgrades.push({ from: u.from, to, note: u.note, index: at + off });
  }

  const hasErr = issues.some((i) => i.level === "error") || checks.some((c) => c.level === "error");
  const verdict = hasErr ? "error" : issues.length || checks.length ? "tip" : "ok";
  return { text, at, chars, tokens, dist, targetWords, overWords, patterns, checks, issues, upgrades, verdict };
}
