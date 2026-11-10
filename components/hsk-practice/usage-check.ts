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

function register(t: TrendItem): UsageTip {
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

  // 뉘앙스
  if (/(자조|풍자|반어|비하|놀림|비꼼|조롱)/.test(note)) {
    tips.push(
      YOU.test(s)
        ? { level: "warn", title: "뉘앙스", text: "자조·풍자 뉘앙스가 있는 말이라 상대(你·您)를 직접 가리키면 놀리는 말처럼 들릴 수 있어요. 나를 주어로 쓰면 더 자연스러워요." }
        : { level: "ok", title: "뉘앙스", text: "자조·풍자 뉘앙스가 있는 말이에요. 나 자신이나 상황을 가볍게 말할 때 잘 어울려요." },
    );
  } else if (/(욕|비속)/.test(note)) {
    tips.push({ level: "warn", title: "뉘앙스", text: "거친 말에서 나온 표현이라 친한 친구 사이에서만 쓰고, 공적인 자리에서는 피하세요." });
  }

  // 격식 문장과 섞임
  if (["abbr", "net", "sns", "drama"].includes(cat) && FORMAL.test(s)) {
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
  return tips;
}
