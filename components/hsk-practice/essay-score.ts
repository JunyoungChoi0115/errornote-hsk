// HSK 3.0 5급 쓰기 예상 점수 — 4대 채점 기준(각 25점, 100점 만점)을 규칙으로 어림한다(무료, AI 없음).
// ① 내용 완결성 ② 언어 정확성·어휘 수준 ③ 구조·논리성 ④ 분량·표기 규범
// 실제 채점관 점수가 아니라 '어디서 깎일지' 보여 주는 추정치다.
import { hanCount, sceneHits, topicHits, type EssayResult } from "./essay-check";
import type { PicStory } from "./hsk30-writing";
import { segment, splitSentences, type LevelDict } from "./sentence-analyze";

export interface Axis {
  key: "content" | "language" | "structure" | "form";
  name: string;
  score: number;
  max: number;
  notes: string[];
}
export interface ScoreItem {
  ok: boolean;
  text: string;
}
export interface Score5 {
  total: number;
  band: "상" | "중" | "하";
  axes: Axis[];
  checklist: ScoreItem[];
  /** 급수표를 아직 못 불러와 어휘 점수를 어림만 한 경우 */
  vocabPending: boolean;
}

/** 1문항 120~150자, 2문항 220~260자를 권장(분량 미달 감점 방지) */
export const SAFE_LEN: Record<0 | 1, [number, number]> = { 0: [120, 150], 1: [220, 260] };
const TARGET: Record<0 | 1, number> = { 0: 100, 1: 200 };

const CONNECT =
  /起初|开始的时候|后来|随后|然后|接着|于是|最后|终于|结果|就在这时|这时|第二天|因为|由于|所以|因此|但是|可是|然而|不过|虽然|尽管|不仅|而且|并且|甚至|为了|只要|只有|即使|如果|经过|总之|从此|一方面|另一方面|首先|其次/;
const FEEL = /感到|觉得|心情|紧张|高兴|开心|难过|害怕|激动|失望|后悔|感动|兴奋|担心|着急|焦急|感激|满意|放心|自信|恐惧|吃惊/;
const HOW = /为了|于是|决定|开始|每天|努力|办法|克服|解决|坚持|练习|准备|经过|请[^，。]{0,6}帮|制定|计划/;
const TAKE = /认识到|明白|懂得|学到|启发|让我|收获|道理|从此|以后|成长|教训|原来/;
const ENDING = /明白|懂得|学到|知道了|从此|以后|下次|一定要|再也|觉得|感到|终于|总之|原来|教训|道理|感激|感谢|表达/;

const clamp = (n: number, max: number) => Math.max(0, Math.min(max, Math.round(n)));
const FORM_IDS = new Set(["punc-half", "punct", "trad"]);
const TYPO = /^typo-/;

export function scoreEssay5(part: 0 | 1, item: PicStory | string | unknown, text: string, res: EssayResult, dict: LevelDict | null): Score5 {
  const count = hanCount(text);
  const sents = splitSentences(text).map((x) => x.s).filter((s) => hanCount(s) > 0);
  const last = sents[sents.length - 1] ?? "";
  const target = TARGET[part];
  const [safeLo] = SAFE_LEN[part];

  // ① 내용 완결성
  const c: string[] = [];
  let content = 0;
  if (part === 0 && item && typeof item === "object" && "who" in (item as PicStory)) {
    const hits = sceneHits(item as PicStory, text);
    const n = hits.filter(Boolean).length;
    content += (20 * n) / hits.length;
    c.push(n === hits.length ? "네 컷이 모두 글에 들어 있어요." : `그림 ${hits.map((h, i) => (h ? 0 : i + 1)).filter(Boolean).join("·")}번 장면의 핵심 행동이 빠졌어요.`);
    const end = ENDING.test(last);
    if (end) content += 5;
    c.push(end ? "결말(느낌·결과)로 끝맺었어요." : "마지막 컷의 결과·느낌으로 끝맺어야 결말 점수를 받아요.");
  } else {
    const prompt = typeof item === "string" ? item : "";
    const t = topicHits(prompt, text);
    const onTopic = t.keys.length === 0 || t.hit.length > 0;
    const parts: [boolean, string, string][] = [
      [onTopic, "주제어가 글에 들어 있어요.", `주제(${t.keys.slice(0, 3).join("·")})와 이어지는 말이 안 보여요 — 주제 이탈로 볼 수 있어요.`],
      [HOW.test(text), "어떻게 했는지(과정·극복)가 나와요.", "어떻게 해결·극복했는지 과정을 써야 해요 (为了… / 于是… / 每天…)."],
      [FEEL.test(text), "그때의 느낌이 들어 있어요.", "그때의 느낌(紧张、激动…)을 넣어 보세요."],
      [TAKE.test(last) || TAKE.test(sents[sents.length - 2] ?? ""), "마지막에 깨달음·얻은 것을 정리했어요.", "요구 조건인 깨달음·느낀 점을 마지막 문단에 꼭 써야 해요 (这次经历让我认识到…)."],
    ];
    for (const [ok, y, n] of parts) {
      if (ok) content += 6.25;
      c.push(ok ? y : n);
    }
  }

  // ② 언어 정확성·어휘 수준
  const l: string[] = [];
  const langIssues = res.issues.filter((i) => !FORM_IDS.has(i.id) && !TYPO.test(i.id));
  const err = langIssues.filter((i) => i.level === "error").length;
  const tip = langIssues.filter((i) => i.level === "tip").length;
  const acc = clamp(15 - 3 * err - tip, 15);
  l.push(err + tip === 0 ? "규칙으로 찾은 문법·어순 오류가 없어요." : `문법 오류 ${err}곳 · 어색한 표현 ${tip}곳 (위 첨삭 참고).`);
  let vocab = 6;
  let vocabPending = true;
  if (dict) {
    vocabPending = false;
    const seen = new Map<string, number>();
    for (const s of sents) for (const tk of segment(s, dict).tokens) if (tk.lv != null && tk.w.length >= 2) seen.set(tk.w, tk.lv);
    const adv = [...seen].filter(([, v]) => v >= 4).map(([w]) => w);
    const basic = [...seen].filter(([, v]) => v <= 3).length;
    const want = part === 0 ? 5 : 8;
    vocab = clamp((10 * Math.min(adv.length, want)) / want, 10);
    l.push(adv.length ? `4급 이상 어휘 ${adv.length}개: ${adv.slice(0, 8).join("、")}${adv.length > 8 ? " …" : ""}` : "4급 이상 어휘가 거의 없어요.");
    if (seen.size >= 6 && basic / seen.size > 0.85) l.push("1~3급 쉬운 단어 위주예요 — 문장별 분석의 '급수 맞춤 추천'으로 바꿔 보세요.");
  } else {
    l.push("어휘 수준은 단어표를 불러오면 계산해요.");
  }
  const language = acc + vocab;

  // ③ 구조·논리성
  const s3: string[] = [];
  const conn = new Set(text.match(new RegExp(CONNECT.source, "g")) ?? []);
  const wantC = part === 0 ? 3 : 4;
  let structure = (12 * Math.min(conn.size, wantC)) / wantC;
  s3.push(conn.size >= wantC ? `연결어 ${conn.size}개: ${[...conn].slice(0, 6).join("、")}` : `연결어가 ${conn.size}개뿐이에요 — 起初 / 随后 / 因此 / 不仅…而且… 를 ${wantC}개 이상 넣어 보세요.`);
  const wantS = part === 0 ? 4 : 6;
  const short = sents.filter((s) => hanCount(s) < 8).length;
  let sc = sents.length >= wantS ? 5 : (5 * sents.length) / wantS;
  if (sents.length >= 3 && short / sents.length > 0.5) {
    sc -= 3;
    s3.push("짧은 단문을 끊어 쓴 곳이 많아요 — 접속사로 두 문장을 이어 복문으로 만들어 보세요.");
  }
  structure += Math.max(0, sc);
  if (part === 1) {
    const paras = text.split(/\n+/).filter((x) => hanCount(x) >= 15).length;
    if (paras >= 2) structure += 4;
    s3.push(paras >= 2 ? `문단 ${paras}개로 나눴어요.` : "문단을 나누지 않았어요 — 도전 / 극복 과정 / 깨달음으로 2~3문단을 나눠 보세요.");
  } else {
    const time = /后来|随后|然后|接着|最后|终于|第二天|就在这时|这时|一天|那天|傍晚|早上/.test(text);
    if (time) structure += 4;
    else s3.push("시간 흐름 표현(就在这时 / 第二天…)으로 컷 사이를 이어 보세요.");
  }
  const endOk = part === 0 ? ENDING.test(last) : TAKE.test(last);
  if (endOk) structure += 4;
  else s3.push("결말이 급하게 끝나요 — 마지막 문장에서 결과·느낌을 정리해 보세요.");

  // ④ 분량·표기 규범
  const f: string[] = [];
  let len: number;
  if (count < target) {
    len = (10 * count) / target;
    f.push(`${count}자 — 최소 ${target}자에 ${target - count}자 모자라요. 분량 미달은 크게 감점돼요.`);
  } else if (count < safeLo) {
    len = 14;
    f.push(`${count}자 — 최소는 넘었지만 ${SAFE_LEN[part][0]}~${SAFE_LEN[part][1]}자로 여유 있게 써 보세요.`);
  } else {
    len = 17;
    f.push(`${count}자 — 분량이 넉넉해요.`);
  }
  const punc = res.issues.filter((i) => i.id === "punc-half").length;
  const trad = res.issues.filter((i) => i.id === "trad").length;
  const typo = res.issues.filter((i) => TYPO.test(i.id)).length;
  const hasStop = /。/.test(text);
  const pScore = clamp((hasStop ? 4 : 2) - 2 * punc, 4);
  if (punc) f.push(`반각 부호 ${punc}곳 — 마침표는 。, 쉼표는 ，로.`);
  else if (!hasStop) f.push("마침표(。)로 문장을 끝내 주세요.");
  const hScore = clamp(4 - 2 * (trad + typo), 4);
  if (trad) f.push(`번체자 ${trad}곳이 섞였어요.`);
  if (typo) f.push(`오탈자 ${typo}곳.`);
  if (!punc && !trad && !typo && hasStop) f.push("문장부호·간체자 표기에 문제가 없어요.");
  const form = len + pScore + hScore;

  const axes: Axis[] = [
    { key: "content", name: "내용 완결성", score: clamp(content, 25), max: 25, notes: c },
    { key: "language", name: "언어 정확성·어휘 수준", score: clamp(language, 25), max: 25, notes: l },
    { key: "structure", name: "구조·논리성", score: clamp(structure, 25), max: 25, notes: s3 },
    { key: "form", name: "분량·표기 규범", score: clamp(form, 25), max: 25, notes: f },
  ];
  const total = axes.reduce((a, x) => a + x.score, 0);
  const deErr = res.issues.filter((i) => i.id.startsWith("de-")).length;
  const checklist: ScoreItem[] = [
    { ok: count >= safeLo, text: `글자 수 여유: ${SAFE_LEN[part][0]}~${SAFE_LEN[part][1]}자 (지금 ${count}자)` },
    { ok: hasStop && punc === 0, text: "문장부호: 마침표는 。, 나열은 、, 일반 쉼표는 ，" },
    { ok: deErr === 0 && trad === 0 && typo === 0, text: "한자 정자: 的/得/地 구분, 번체자·오탈자 없음" },
  ];
  return { total, band: total >= 80 ? "상" : total >= 60 ? "중" : "하", axes, checklist, vocabPending };
}

export const BAND_INFO: Record<Score5["band"], { t: string; d: string }> = {
  상: { t: "상위권 (80~100점)", d: "요구 조건·그림 맥락을 정확히 반영하고, 5급 어휘와 복문을 자연스럽게 썼어요." },
  중: { t: "중위권 (60~79점)", d: "줄거리·주제는 채웠지만 어휘가 단순하거나 단문 위주예요. 연결어와 5급 어휘를 늘려 보세요." },
  하: { t: "하위권 (60점 미만)", d: "핵심 내용이 빠졌거나 분량이 모자라요. 먼저 내용과 글자 수부터 채워 보세요." },
};
