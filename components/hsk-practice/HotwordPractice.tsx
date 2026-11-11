"use client";

import { useMemo, useState } from "react";
import { ArrowLeft, Check, Loader2, RotateCcw, Volume2, X } from "lucide-react";
import { Link } from "@/i18n/routing";
import { pinyinToneParts, toneTextClass } from "@/lib/pinyin-tone";
import { playNormalized } from "@/lib/normalize-audio";
import { speak as browserSpeak, ttsSupported } from "@/lib/hsk-practice/tts";
import { useHskData } from "@/lib/hsk-practice/data";
import { catOf } from "@/lib/hsk-practice/constants";
import { checkGrammar } from "@/lib/hsk-practice/grammar-check";
import { CONCEPT_UNITS } from "@/lib/hsk-practice/concepts";
import { REG_LABEL, TONE_LABEL, usageTips } from "./usage-check";
import type { TrendItem } from "@/lib/hsk-practice/types";
import { useWordbook } from "@/lib/hsk-practice/use-progress";
import { LoadState } from "./ui";

// 今日热词 '이 단어로 연습해 볼까요!' — 조사해 둔 신조어 데이터(trend.json)로 AI 없이:
// ① 단어·예문 익히기 ② 뜻 고르기 ③ 예문 빈칸 ④ 예문 어순 맞추기 ⑤ 내 문장 쓰기(자가 점검 + 단어장 담기)

interface Word {
  id: string;
  term: string;
  pinyin: string | null;
  meaning: string | null;
  example: string | null;
  examplePinyin?: string | null;
  exampleMeaning?: string | null;
}

const PUNCT = /[，。！？、；：,.!?~…"'“”‘’（）()\s]/;
let serverTtsOff = false;

function shuffle<T>(a: T[]): T[] {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

/** 사전 단어 + 热词로 앞에서부터 가장 긴 단어를 잘라 낸 뒤, 조각이 너무 많으면 이웃끼리 붙인다 */
function segment(sentence: string, words: Set<string>, term: string): string[] {
  const s = sentence.trim();
  const out: string[] = [];
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (PUNCT.test(ch)) {
      if (out.length) out[out.length - 1] += ch.trim();
      i++;
      continue;
    }
    if (s.startsWith(term, i)) {
      out.push(term);
      i += term.length;
      continue;
    }
    // 영문(city 등)은 한 덩어리
    const latin = /^[A-Za-z]+/.exec(s.slice(i));
    if (latin) {
      out.push(latin[0]);
      i += latin[0].length;
      continue;
    }
    let hit = ch;
    for (let len = 4; len >= 2; len--) {
      const w = s.slice(i, i + len);
      if (w.length === len && words.has(w)) {
        hit = w;
        break;
      }
    }
    out.push(hit);
    i += hit.length;
  }
  // 조각이 7개를 넘으면 한 글자짜리를 이웃과 합쳐 줄인다(热词 조각은 그대로)
  const merged = [...out];
  let guard = 0;
  while (merged.length > 7 && guard++ < 30) {
    let k = merged.findIndex((t, idx) => t !== term && t.replace(PUNCT, "").length === 1 && idx + 1 < merged.length && merged[idx + 1] !== term);
    if (k < 0) k = merged.findIndex((t, idx) => t !== term && idx + 1 < merged.length && merged[idx + 1] !== term);
    if (k < 0) break;
    merged.splice(k, 2, merged[k] + merged[k + 1]);
  }
  return merged.filter(Boolean);
}

function Pinyin({ text, className = "" }: { text: string; className?: string }) {
  return (
    <span lang="zh-Latn" className={className}>
      {pinyinToneParts(text).map((p, i) => (
        <span key={i} className={toneTextClass(p.tone)}>
          {p.text}
        </span>
      ))}
    </span>
  );
}

function Choice({
  options,
  answer,
  onDone,
  zh = false,
}: {
  options: string[];
  answer: string;
  onDone: (ok: boolean) => void;
  zh?: boolean;
}) {
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <div className="grid gap-1.5">
      {options.map((o) => {
        const done = picked !== null;
        const isAns = o === answer;
        const cls = !done
          ? "border-line2 bg-raise hover:border-focus"
          : isAns
            ? "border-jade bg-jade/10"
            : o === picked
              ? "border-seal bg-seal-soft/60"
              : "border-line2 bg-raise opacity-60";
        return (
          <button
            key={o}
            type="button"
            disabled={done}
            onClick={() => {
              setPicked(o);
              onDone(o === answer);
            }}
            className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-[14px] text-ink ${cls}`}
          >
            <span lang={zh ? "zh" : undefined} className={zh ? "font-cn-sans" : ""}>
              {o}
            </span>
            {done && isAns && <Check size={15} className="ml-auto text-jade" aria-hidden />}
            {done && !isAns && o === picked && <X size={15} className="ml-auto text-seal" aria-hidden />}
          </button>
        );
      })}
    </div>
  );
}

/** 신조어 → 연습용 단어(예문은 ex, 없으면 그 단어가 들어간 대화 줄) */
function fromTrend(t: TrendItem): Word {
  const line = t.ex ?? t.d?.find((l) => l.z.includes(t.h)) ?? t.d?.[0];
  return {
    id: t.h,
    term: t.h,
    pinyin: t.p,
    meaning: t.k,
    example: line?.z ?? null,
    examplePinyin: line?.p ?? null,
    exampleMeaning: line?.k ?? null,
  };
}

export default function HotwordPractice({ term }: { term: string | null }) {
  const { data } = useHskData("dict", "trend");
  const wordbook = useWordbook();
  const [saved, setSaved] = useState(false);
  const [speaking, setSpeaking] = useState<string | null>(null);
  const [score, setScore] = useState<{ meaning?: boolean; blank?: boolean; order?: boolean }>({});
  const [order, setOrder] = useState<string[]>([]);
  const [mine, setMine] = useState("");
  const [mineSay, setMineSay] = useState<"idle" | "loading" | "playing">("idle");
  const [checked, setChecked] = useState("");

  const trendItem = useMemo(() => data?.trend.find((t) => t.h === term) ?? data?.trend[0] ?? null, [data, term]);
  const word = useMemo(() => (trendItem ? fromTrend(trendItem) : null), [trendItem]);
  // 보기(오답)는 같은 분야 단어에서
  const others = useMemo(() => {
    if (!data || !trendItem) return [];
    const same = data.trend.filter((t) => t.h !== trendItem.h && catOf(t) === catOf(trendItem));
    const pool = same.length >= 3 ? same : data.trend.filter((t) => t.h !== trendItem.h);
    return pool.map(fromTrend);
  }, [data, trendItem]);

  const meaningOpts = useMemo(
    () => (word?.meaning ? shuffle([word.meaning, ...shuffle(others.filter((o) => o.meaning).map((o) => o.meaning!)).slice(0, 3)]) : []),
    [word, others],
  );
  const termOpts = useMemo(() => (word ? shuffle([word.term, ...shuffle(others.map((o) => o.term)).slice(0, 3)]) : []), [word, others]);
  const tokens = useMemo(() => {
    if (!word?.example || !data) return [];
    const set = new Set(data.dict.map((d) => d.h));
    return segment(word.example, set, word.term);
  }, [word, data]);
  const scrambled = useMemo(() => {
    let s = shuffle(tokens.map((t, i) => ({ t, i })));
    if (tokens.length > 1 && s.every((x, k) => x.i === k)) s = [...s.slice(1), s[0]];
    return s;
  }, [tokens]);

  if (!data || !word) return <LoadState />;

  async function say(text: string) {
    if (speaking) return;
    const fallback = () => ttsSupported() && browserSpeak(text.replace(/[가-힣]+/g, " "));
    if (serverTtsOff) return void fallback();
    setSpeaking(text);
    try {
      const r = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, voice: "bright" }),
      });
      if (!r.ok) {
        serverTtsOff = true;
        fallback();
        return;
      }
      await playNormalized(await r.blob());
    } catch {
      fallback();
    } finally {
      setSpeaking(null);
    }
  }

  const SpeakBtn = ({ text, label }: { text: string; label: string }) => (
    <button
      type="button"
      onClick={() => void say(text)}
      aria-label={speaking === text ? "음성 생성 중" : label}
      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-transform active:scale-90 ${speaking === text ? "border-seal bg-seal text-white" : "border-hairline bg-surface text-bodytx hover:text-seal"}`}
    >
      {speaking === text ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <Volume2 size={15} aria-hidden />}
    </button>
  );

  const built = order.join("");
  const orderDone = tokens.length > 0 && order.length === tokens.length;
  const orderOk = orderDone && built === tokens.join("");
  const blanked = word.example ? word.example.split(word.term).join("＿＿") : "";
  const hasTerm = mine.includes(word.term);
  const longEnough = mine.replace(/\s/g, "").length >= word.term.length + 4;
  const endsWell = /[。！？!?~]$/.test(mine.trim());
  const doneCount = Object.values(score).filter((v) => v !== undefined).length;
  const okCount = Object.values(score).filter(Boolean).length;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link href="/learn" className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-bodytx hover:text-ink">
        <ArrowLeft size={14} aria-hidden /> 학습 홈
      </Link>

      {/* ① 단어·예문 익히기 */}
      <section className="hsk-card accent p-5 text-center">
        <p className="hsk-eyebrow">今日热词 · ① 익히기</p>
        <div className="mt-2 flex items-center justify-center gap-2">
          <span lang="zh" className="font-cn text-3xl font-semibold text-seal">
            {word.term}
          </span>
          <SpeakBtn text={word.term} label={`${word.term} 발음 듣기`} />
        </div>
        {word.pinyin && <Pinyin text={word.pinyin} className="mt-1 block text-[15px]" />}
        {word.meaning && <p className="mt-1 text-[14px] text-bodytx">{word.meaning}</p>}
        {word.example && (
          <div className="mt-3 flex items-center gap-2 rounded-xl2 bg-surface-2 p-3 text-left">
            <div className="min-w-0 flex-1">
              <p lang="zh" className="font-cn text-[15px] text-ink">
                {word.example}
              </p>
              {word.examplePinyin && <Pinyin text={word.examplePinyin} className="mt-0.5 block text-[12.5px]" />}
              {word.exampleMeaning && <p className="mt-0.5 text-[12.5px] text-bodytx">{word.exampleMeaning}</p>}
            </div>
            <SpeakBtn text={word.example} label="예문 듣기" />
          </div>
        )}
        <p className="mt-2 text-[11.5px] text-muted">🔊를 눌러 듣고 소리 내어 두 번 따라 읽어 보세요.</p>
        {trendItem && (trendItem.reg || trendItem.combo || trendItem.more) && <UsageMemo item={trendItem} />}
      </section>

      {/* ② 뜻 고르기 */}
      {meaningOpts.length >= 2 && (
        <section className="rounded-xl3 border border-hairline bg-surface p-4">
          <p className="hsk-eyebrow">② 뜻 고르기</p>
          <p lang="zh" className="mt-1 font-cn text-[18px] text-ink">
            {word.term} 의 뜻은?
          </p>
          <div className="mt-2">
            <Choice options={meaningOpts} answer={word.meaning!} onDone={(ok) => setScore((s) => ({ ...s, meaning: ok }))} />
          </div>
        </section>
      )}

      {/* ③ 예문 빈칸 */}
      {word.example && word.example.includes(word.term) && termOpts.length >= 2 && (
        <section className="rounded-xl3 border border-hairline bg-surface p-4">
          <p className="hsk-eyebrow">③ 빈칸 채우기</p>
          <p lang="zh" className="mt-1 font-cn text-[16px] leading-relaxed text-ink">
            {blanked}
          </p>
          {word.exampleMeaning && <p className="mt-0.5 text-[12.5px] text-muted">{word.exampleMeaning}</p>}
          <div className="mt-2">
            <Choice zh options={termOpts} answer={word.term} onDone={(ok) => setScore((s) => ({ ...s, blank: ok }))} />
          </div>
        </section>
      )}

      {/* ④ 어순 맞추기 */}
      {tokens.length >= 3 && (
        <section className="rounded-xl3 border border-hairline bg-surface p-4">
          <div className="flex items-baseline justify-between">
            <p className="hsk-eyebrow">④ 어순 맞추기</p>
            <button type="button" onClick={() => setOrder([])} className="inline-flex items-center gap-1 text-[12px] text-bodytx underline">
              <RotateCcw size={12} aria-hidden /> 다시
            </button>
          </div>
          {word.exampleMeaning && <p className="mt-1 text-[13px] text-bodytx">「{word.exampleMeaning}」를 중국어로 순서대로 눌러 만드세요.</p>}
          <p
            lang="zh"
            className={`mt-2 min-h-[44px] rounded-lg border px-3 py-2 font-cn text-[16px] ${
              orderDone ? (orderOk ? "border-jade bg-jade/10" : "border-seal bg-seal-soft/50") : "border-dashed border-line2"
            }`}
          >
            {built || <span className="text-[13px] text-muted">아래 조각을 눌러요</span>}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {scrambled.map(({ t, i }) => {
              const used = order.length > 0 && usedIdx(order, scrambled, i);
              return (
                <button
                  key={i}
                  type="button"
                  disabled={used || orderDone}
                  onClick={() => {
                    const next = [...order, t];
                    setOrder(next);
                    if (next.length === tokens.length) setScore((s) => ({ ...s, order: next.join("") === tokens.join("") }));
                  }}
                  lang="zh"
                  className="hsk-chip font-cn-sans text-[15px] disabled:opacity-30"
                >
                  {t}
                </button>
              );
            })}
          </div>
          {orderDone && (
            <p className={`mt-2 text-[13px] font-semibold ${orderOk ? "text-jade" : "text-seal"}`}>
              {orderOk ? "정답이에요! 👏" : (
                <>
                  정답: <span lang="zh" className="font-cn">{word.example}</span>
                </>
              )}
            </p>
          )}
        </section>
      )}

      {/* ⑤ 내 문장 쓰기 */}
      <section className="hsk-card p-4">
        <p className="hsk-eyebrow">⑤ 내 문장 만들기</p>
        <p className="mt-1 text-[13px] text-bodytx">
          <b lang="zh" className="font-cn text-seal">
            {word.term}
          </b>{" "}
          를 넣어 나만의 문장을 써 보세요.
        </p>
        <textarea
          rows={3}
          value={mine}
          onChange={(e) => setMine(e.target.value)}
          lang="zh"
          placeholder={word.example ?? ""}
          className="mt-2 w-full rounded-lg border border-line2 bg-surface px-3 py-2 font-cn text-[15px] text-ink outline-none focus:border-focus"
          aria-label="내 문장"
        />
        <ul className="mt-2 space-y-1 text-[12.5px]">
          {[
            [hasTerm, `「${word.term}」를 넣었어요`],
            [longEnough, "주어·서술어가 있는 완전한 문장 길이예요"],
            [endsWell, "문장부호(。！？)로 끝냈어요"],
          ].map(([ok, label]) => (
            <li key={String(label)} className={ok ? "text-jade" : "text-muted"}>
              {ok ? "✓" : "○"} {label}
            </li>
          ))}
        </ul>
        <div className="mt-3 flex flex-wrap gap-2">
          {mine.trim() && (
            <button
              type="button"
              aria-pressed={mineSay !== "idle"}
              aria-live="polite"
              onClick={async () => {
                if (mineSay !== "idle") return;
                const text = mine;
                setMineSay("loading");
                await say(text);
                // 재생이 시작되면 글자 수에 맞춰 잠시 '재생 중' 표시
                setMineSay("playing");
                setTimeout(() => setMineSay("idle"), Math.min(9000, Math.max(1800, text.length * 300)));
              }}
              className={`hsk-chip inline-flex items-center gap-1 transition-transform active:scale-95 ${
                mineSay !== "idle" ? "!border-seal !bg-seal !text-white" : ""
              }`}
            >
              {mineSay === "loading" ? (
                <>
                  <Loader2 size={14} className="animate-spin" aria-hidden /> 음성 만드는 중…
                </>
              ) : mineSay === "playing" ? (
                <>
                  <Volume2 size={14} className="animate-pulse" aria-hidden /> 재생 중…
                </>
              ) : (
                <>
                  <Volume2 size={14} aria-hidden /> 내 문장 들어 보기
                </>
              )}
            </button>
          )}
          {mine.trim() && (
            <button
              type="button"
              onClick={() => setChecked(mine)}
              className="hsk-chip inline-flex items-center gap-1 transition-transform active:scale-95"
            >
              🔍 문법·쓰임 점검
            </button>
          )}
          <button
            type="button"
            disabled={saved || wordbook.has(word.term)}
            onClick={async () => {
              const ok = await wordbook.add({ h: word.term, p: word.pinyin ?? undefined, k: word.meaning ?? undefined });
              if (ok) setSaved(true);
            }}
            className="hsk-chip disabled:opacity-50"
          >
            {saved || wordbook.has(word.term) ? "단어장에 담았어요" : "단어장에 담기"}
          </button>
        </div>
        {checked.trim() && trendItem && checked === mine && <SentenceCheck item={trendItem} text={checked} />}
      </section>

      {doneCount > 0 && (
        <p className="text-center text-[13px] font-semibold text-bodytx">
          연습 {okCount}/{doneCount} 정답 · <Link href="/learn" className="text-seal underline">다른 단어도 보러 가기</Link>
        </p>
      )}
    </div>
  );
}

/** 같은 글자 조각이 여러 개일 때도 눌린 순서대로 하나씩 비활성화 */
function usedIdx(order: string[], scrambled: { t: string; i: number }[], i: number): boolean {
  const me = scrambled.find((x) => x.i === i)!;
  const sameBefore = scrambled.filter((x) => x.t === me.t);
  const rank = sameBefore.findIndex((x) => x.i === i);
  const usedCount = order.filter((t) => t === me.t).length;
  return rank < usedCount;
}

/** ① 아래 쓰임 메모 — 신조어 쓰임 조사(격식·뉘앙스·대표 결합·피할 상황·추가 예문) */
function UsageMemo({ item }: { item: TrendItem }) {
  const regCls = { chat: "bg-blue-soft text-blue-dark", talk: "bg-jade/15 text-jade", formal: "bg-gold/25 text-gold-dark" } as const;
  const toneCls = item.tone === "neg" ? "bg-seal/15 text-seal" : item.tone === "self" || item.tone === "sat" ? "bg-gold/20 text-gold-dark" : "bg-surface-2 text-bodytx";
  return (
    <div className="mt-3 space-y-1.5 rounded-xl2 border border-hairline bg-surface p-3 text-left">
      <p className="flex flex-wrap items-center gap-1.5 text-[12px] font-bold text-ink">
        쓰임 메모
        {item.reg && <span className={`rounded px-1.5 py-0.5 text-[11px] ${regCls[item.reg]}`}>{REG_LABEL[item.reg]}</span>}
        {item.tone && <span className={`rounded px-1.5 py-0.5 text-[11px] ${toneCls}`}>{TONE_LABEL[item.tone]}</span>}
      </p>
      {item.combo && (
        <p className="text-[12.5px] text-bodytx">
          자주 붙는 말{" "}
          {item.combo.map((c) => (
            <span key={c} lang="zh" className="mr-1 rounded bg-surface-2 px-1.5 font-cn text-ink">
              {c}
            </span>
          ))}
        </p>
      )}
      {item.avoid && <p className="text-[12.5px] text-bodytx">⚠ {item.avoid}</p>}
      {item.more && (
        <ul className="space-y-0.5">
          {item.more.map((z) => (
            <li key={z} lang="zh" className="font-cn text-[13.5px] text-ink">
              · {z}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** ⑤ 내 문장 — 규칙 문법 점검 + 실생활 쓰임 점검 */
function SentenceCheck({ item, text }: { item: TrendItem; text: string }) {
  const hits = checkGrammar(text);
  const tips = usageTips(item, text);
  const tone = { ok: "text-jade", tip: "text-gold-dark", warn: "text-seal" } as const;
  return (
    <div className="mt-3 space-y-3 rounded-lg border border-hairline bg-surface-2 p-3" aria-live="polite">
      <div>
        <p className="text-[12px] font-bold text-ink">문법 점검</p>
        {hits.length === 0 ? (
          <p className="mt-1 text-[12.5px] text-jade">✓ 자주 틀리는 문법 규칙에 걸린 곳이 없어요.</p>
        ) : (
          <ul className="mt-1 space-y-2">
            {hits.map((g, i) => {
              const unit = CONCEPT_UNITS[g.rule.unit];
              return (
                <li key={`${g.rule.id}-${i}`} className="text-[12.5px] leading-relaxed">
                  <span className={g.rule.level === "error" ? "font-bold text-seal" : "font-bold text-gold-dark"}>
                    {g.rule.level === "error" ? "고쳐요" : "다듬기"} · {g.rule.title}
                  </span>
                  <span className="ml-1 rounded bg-gold/20 px-1 font-cn-sans text-ink" lang="zh">
                    {g.text}
                  </span>
                  <p className="text-bodytx">{g.rule.why}</p>
                  <p lang="zh" className="text-ink">
                    👉 {g.rule.fix}
                  </p>
                  {unit && (
                    <details>
                      <summary className="cursor-pointer text-[11.5px] font-semibold text-seal">개념 다시 보기 · {unit.title}</summary>
                      <div className="hsk-article mt-1 text-[12.5px] leading-[1.7] text-bodytx" dangerouslySetInnerHTML={{ __html: unit.html }} />
                    </details>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <div>
        <p className="text-[12px] font-bold text-ink">실생활에서 이렇게 써도 될까?</p>
        <ul className="mt-1 space-y-1.5">
          {tips.map((t, i) => (
            <li key={i} className="text-[12.5px] leading-relaxed text-bodytx">
              <b className={tone[t.level]}>
                {t.level === "ok" ? "✓" : t.level === "warn" ? "⚠" : "•"} {t.title}
              </b>{" "}
              {t.text}
            </li>
          ))}
        </ul>
      </div>
      <p className="text-[11px] text-muted">규칙과 단어 자료로 점검해요. 규칙 밖의 어색함은 못 잡을 수 있어요.</p>
    </div>
  );
}
