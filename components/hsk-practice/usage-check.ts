// 신조어 '내 문장 만들기' 실생활 적합성 점검 (무료, 규칙 기반)
// 근거: trend.json 의 분야(cat)·배지(badge)·드라마(genre)·해설(note)·예문(ex·d)
// - 어느 자리에서 써도 되는지(말투·격식) / 뉘앙스 주의 / 예문 속 결합(앞에 오는 동사 등)과 비교 / 격식 문장과의 어울림
import type { TrendItem } from "@/lib/hsk-practice/types";
import { catOf } from "@/lib/hsk-practice/constants";

export interface UsageTip {
  level: "ok" | "tip" | "warn";
  title: string;
  text: string;
}

const PUNCT = /[，。！？、；：,.!?~…"'“”‘’「」（）()\s]/;
const FORMAL = /(因此|然而|此外|据悉|据报道|本人|贵公司|尊敬的|综上所述|特此|敬请|报告显示|研究表明|与此同时)/;
const YOU = /(你|您)/;

export const REG_LABEL = { chat: "채팅만", talk: "대화 OK", formal: "기사·공식 OK" } as const;
export const TONE_LABEL = { pos: "긍정", neu: "중립", self: "자조", sat: "풍자", neg: "비하" } as const;

function register(t: TrendItem): UsageTip {
  // 쓰임 조사(격식)가 있으면 그것을 먼저 따른다
  if (t.reg) {
    const base =
      t.reg === "chat"
        ? "메신저·댓글 같은 채팅에서만 자연스러워요. 말로 하거나 발표·보고서·이메일에는 쓰지 않아요."
        : t.reg === "talk"
          ? "친구·동료와의 대화나 SNS에서는 자연스러워요. 격식 있는 글에서는 피하거나 따옴표로 묶어 주세요."
          : "기사·공식 글에도 나오는 말이라 격식 있는 자리에서도 쓸 수 있어요.";
    return { level: t.reg === "formal" ? "ok" : "tip", title: `쓰는 자리 · ${REG_LABEL[t.reg]}`, text: t.avoid ? `${base} 주의: ${t.avoid}` : base };
  }
  const cat = catOf(t);
  const badge = t.badge ?? "";
  if (badge.includes("숫자 해음"))
    return { level: "tip", title: "쓰는 자리", text: "숫자 발음을 빌린 채팅용 표현이에요. 메신저·댓글에서만 쓰고, 말이나 격식 있는 글에는 쓰지 않아요." };
  if (cat === "abbr" || badge.includes("이니셜"))
    return { level: "tip", title: "쓰는 자리", text: "채팅·댓글용 축약어예요. 친구와 메신저로는 자연스럽지만, 말로 하거나 보고서·이메일에는 안 써요." };
  if (cat === "drama")
    return {
      level: "tip",
      title: "쓰는 자리",
      text: `드라마${t.genre ? `(${t.genre})` : ""} 대사에서 퍼진 밈이에요. 그 드라마를 아는 사람끼리 농담으로 쓰면 재미있고, 모르는 사람에게는 설명이 필요해요.`,
    };
  if (cat === "net" || cat === "sns")
    return { level: "tip", title: "쓰는 자리", text: "인터넷·SNS 구어예요. 친구 사이 대화나 댓글에는 자연스럽지만, 수업 발표·보고서·윗사람에게는 피하는 게 좋아요." };
  if (cat === "year")
    return { level: "ok", title: "쓰는 자리", text: "언론·기관이 고른 그해의 유행어라 뉴스·기사에도 나와요. 비교적 격식 있는 글에도 쓸 수 있어요(처음 쓸 때는 따옴표로 묶기)." };
  if (["life", "work", "mind", "rel"].includes(cat))
    return { level: "ok", title: "쓰는 자리", text: "사회 현상을 가리키는 신조어라 일상 대화와 기사 모두에서 써요. 격식 있는 글에서는 「」나 따옴표로 묶어 쓰면 자연스러워요." };
  return { level: "tip", title: "쓰는 자리", text: "신조어라 친구 사이 대화에서 쓰는 게 가장 자연스러워요." };
}

/** 예문 속에서 단어 바로 앞에 붙은 말(1~2글자) */
function prefixes(lines: string[], h: string): string[] {
  const out = new Set<string>();
  for (const z of lines) {
    let i = z.indexOf(h);
    while (i > 0) {
      const before = z.slice(Math.max(0, i - 2), i);
      const clean = before.replace(new RegExp(`.*${PUNCT.source}`), "");
      if (clean) out.add(clean);
      i = z.indexOf(h, i + h.length);
    }
  }
  return [...out];
}

export function usageTips(t: TrendItem, sentence: string): UsageTip[] {
  const s = sentence.trim();
  const tips: UsageTip[] = [register(t)];
  if (!s || !s.includes(t.h)) return tips;
  const cat = catOf(t);
  const note = (t.note ?? "").replace(/<[^>]+>/g, "");

  // 뉘앙스 — 조사 자료 우선
  if (t.tone === "neg") {
    tips.push({ level: "warn", title: "뉘앙스 · 비하", text: "남을 낮추는 뉘앙스가 있는 말이에요. 특정 사람을 가리켜 쓰면 무례하게 들려요. 뜻을 이해하는 데 그치거나, 인용할 때만 쓰세요." });
  } else if (t.tone === "self" || t.tone === "sat") {
    tips.push(
      YOU.test(s)
        ? { level: "warn", title: `뉘앙스 · ${TONE_LABEL[t.tone]}`, text: "상대(你·您)를 직접 가리키면 놀리는 말처럼 들릴 수 있어요. 나를 주어로 쓰거나 상황을 말할 때 쓰면 자연스러워요." }
        : { level: "ok", title: `뉘앙스 · ${TONE_LABEL[t.tone]}`, text: t.tone === "self" ? "나 자신이나 상황을 가볍게 자조할 때 잘 어울려요." : "세태를 비꼬는 말이라 상황·현상을 말할 때 잘 어울려요." },
    );
  } else if (t.tone === "pos") {
    tips.push({ level: "ok", title: "뉘앙스 · 긍정", text: "칭찬·감탄하는 긍정적인 말이에요." });
  } else if (t.tone) {
    // 중립 — 아래 해설 기반 점검은 건너뜀
  } else if (/(자조|풍자|반어|비하|놀림|비꼼|조롱)/.test(note)) {
    tips.push(
      YOU.test(s)
        ? { level: "warn", title: "뉘앙스", text: "자조·풍자 뉘앙스가 있는 말이라 상대(你·您)를 직접 가리키면 놀리는 말처럼 들릴 수 있어요. 나를 주어로 쓰면 더 자연스러워요." }
        : { level: "ok", title: "뉘앙스", text: "자조·풍자 뉘앙스가 있는 말이에요. 나 자신이나 상황을 가볍게 말할 때 잘 어울려요." },
    );
  } else if (/(욕|비속)/.test(note)) {
    tips.push({ level: "warn", title: "뉘앙스", text: "거친 말에서 나온 표현이라 친한 친구 사이에서만 쓰고, 공적인 자리에서는 피하세요." });
  }

  // 격식 문장과 섞임
  if ((t.reg ? t.reg !== "formal" : ["abbr", "net", "sns", "drama"].includes(cat)) && FORMAL.test(s)) {
    tips.push({ level: "warn", title: "말투 섞임", text: "因此·然而 같은 글말 문장 안에 인터넷 유행어를 넣으면 어색해요. 말투를 대화체로 맞추거나 유행어를 따옴표로 묶어 보세요." });
  }

  // 예문 속 결합과 비교
  const lines = [t.ex?.z, ...(t.d ?? []).map((l) => l.z)].filter((z): z is string => !!z && z.includes(t.h));
  const pre = prefixes(lines, t.h);
  const mine = prefixes([s], t.h);
  if (pre.length && mine.length) {
    const same = mine.some((m) => !/当[做作]$/.test(m) && pre.some((p) => p === m || p.slice(-1) === m.slice(-1)));
    const sample = lines[0];
    if (!same) {
      tips.push({
        level: "tip",
        title: "자주 쓰는 결합",
        text: `예문에서는 「${[...new Set(pre.map((p) => p.slice(-1)))].map((c) => c + t.h).join("」「")}」처럼 써요. 내 문장의 「${mine[0]}${t.h}」도 뜻이 통하는지 예문(${sample})과 비교해 보세요.`,
      });
    } else {
      tips.push({ level: "ok", title: "자주 쓰는 결합", text: `「${mine[0]}${t.h}」 — 예문과 같은 방식으로 썼어요.` });
    }
  }
  // 조사한 대표 결합과 비교
  if (t.combo?.length) {
    const hit = t.combo.find((c) => s.includes(c.replace(/[「」]/g, "")));
    tips.push(
      hit
        ? { level: "ok", title: "대표 결합", text: `「${hit}」 — 실제로 자주 쓰는 결합으로 썼어요.` }
        : { level: "tip", title: "대표 결합", text: `실제로는 「${t.combo.join("」「")}」처럼 자주 써요. 한번 넣어 보세요.` },
    );
  }
  return tips;
}
