"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Flame, Loader2, Search, Volume2, X } from "lucide-react";
import { useRouter } from "@/i18n/routing";
import { pinyinToneParts, toneTextClass } from "@/lib/pinyin-tone";
import { playNormalized } from "@/lib/normalize-audio";
import { speak as browserSpeak, ttsSupported } from "@/lib/hsk-practice/tts";
import { useHskData } from "@/lib/hsk-practice/data";
import { catOf, TCATS, TCAT_LABEL, TTHEME } from "@/lib/hsk-practice/constants";
import type { TrendItem } from "@/lib/hsk-practice/types";

// 今日热词 — 예전 HSK 대비 사이트(hskpractice100)처럼, 조사해 둔 신조어·유행어(trend.json 401개)를
// 분야별로 넘겨 보는 카드뉴스. 생성(AI) 없이 단어·뜻·설명·예시 문장(대화)만 보여 준다.

let serverTtsOff = false;
const zhOnly = (t: string) => t.replace(/[가-힣]+/g, " ").replace(/\s+/g, " ").trim();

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

// 설정의 '今日热词 관심분야'(게임·연예·사회·경제·일상·밈) → 신조어 분야·키워드
const INTEREST_MATCH: Record<string, (t: TrendItem) => boolean> = {
  game: (t) => /게임|游戏|电竞|玩家|手游|원신|오락/.test(`${t.k} ${t.note ?? ""}`),
  entertainment: (t) => ["drama", "sns"].includes(catOf(t)) || /연예|아이돌|드라마|예능|가수|배우|팬덤|콘서트|추성/.test(`${t.k} ${t.note ?? ""}`),
  society: (t) => ["year", "mind"].includes(catOf(t)),
  economy: (t) => ["work", "life"].includes(catOf(t)) || /소비|돈|월급|경제|취업|직장/.test(`${t.k} ${t.note ?? ""}`),
  daily: (t) => ["life", "rel", "mind"].includes(catOf(t)),
  meme: (t) => ["net", "abbr", "sns"].includes(catOf(t)),
};
const INTEREST_LABEL: Record<string, string> = { game: "게임", entertainment: "연예", society: "사회", economy: "경제", daily: "일상", meme: "밈" };

// 매번 다른 단어부터 — 들어올 때마다 섞고, 최근에 본 단어는 뒤로 보낸다(이 기기 기록)
const SEEN_KEY = "en-trend-seen-v1";
function loadSeen(): string[] {
  try {
    return JSON.parse(window.localStorage.getItem(SEEN_KEY) ?? "[]") as string[];
  } catch {
    return [];
  }
}
function markSeen(h: string) {
  try {
    const next = [h, ...loadSeen().filter((x) => x !== h)].slice(0, 120);
    window.localStorage.setItem(SEEN_KEY, JSON.stringify(next));
  } catch {
    /* 저장 불가 — 무시 */
  }
}
function shuffled<T>(a: T[], seed: number): T[] {
  const r = [...a];
  let x = seed || 1;
  for (let i = r.length - 1; i > 0; i--) {
    x = (x * 1103515245 + 12345) & 0x7fffffff;
    const j = x % (i + 1);
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}


const iconBtn =
  "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-hairline bg-surface text-bodytx transition-colors hover:bg-terra-soft hover:text-terra-dark disabled:opacity-40";

export default function TrendWordCard() {
  const router = useRouter();
  const { data, error } = useHskData("trend");
  const [cat, setCat] = useState("all");
  const [interests, setInterests] = useState<string[]>([]);
  const [seed, setSeed] = useState(0);
  const [seen, setSeen] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [idx, setIdx] = useState<number | null>(null);
  const [gender, setGender] = useState<"female" | "male">("female");
  const [speakingText, setSpeakingText] = useState<string | null>(null);
  const cache = useRef<Map<string, Blob>>(new Map());
  const touchX = useRef<number | null>(null);

  // 관심분야 불러오기 + 이번 방문의 섞는 순서
  useEffect(() => {
    setSeed(Math.floor(Math.random() * 1e9));
    setSeen(loadSeen());
    fetch("/api/hotwords/interests")
      .then((r) => (r.ok ? r.json() : { categories: [] }))
      .then((d: { categories?: string[] }) => {
        const c = (d.categories ?? []).filter((x) => INTEREST_MATCH[x]);
        setInterests(c);
        if (c.length) setCat("mine");
      })
      .catch(() => {});
  }, []);

  const list = useMemo(() => {
    const all = data?.trend ?? [];
    const q = query.trim().toLowerCase();
    let hits = all.filter(
      (t) =>
        (cat === "all" || (cat === "mine" ? interests.some((k) => INTEREST_MATCH[k]?.(t)) : catOf(t) === cat)) &&
        (!q || t.h.toLowerCase().includes(q) || t.p.toLowerCase().replace(/\s/g, "").includes(q.replace(/\s/g, "")) || t.k.includes(q)),
    );
    if (!hits.length && cat === "mine") hits = all; // 관심분야에 맞는 단어가 없으면 전체에서
    if (q || !seed) return hits;
    // 섞되, 최근에 본 단어는 뒤로
    const mixed = shuffled(hits, seed);
    const recent = new Set(seen);
    return [...mixed.filter((t) => !recent.has(t.h)), ...mixed.filter((t) => recent.has(t.h))];
    // seen 은 처음 한 번만 반영(넘기는 중에 순서가 바뀌지 않게)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, cat, query, interests, seed]);

  const i = Math.min(idx ?? 0, Math.max(0, list.length - 1));
  const word: TrendItem | undefined = list[i];
  useEffect(() => {
    if (word) markSeen(word.h);
  }, [word]);

  async function say(text: string) {
    if (speakingText) return;
    const fallback = () => ttsSupported() && browserSpeak(zhOnly(text) || text, gender);
    if (serverTtsOff) return void fallback();
    const key = `${gender}:${text}`;
    const hit = cache.current.get(key);
    if (hit) {
      try {
        await playNormalized(hit);
        return;
      } catch {
        /* 새로 만든다 */
      }
    }
    setSpeakingText(text);
    try {
      const r = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, voice: "bright", gender }),
      });
      if (!r.ok) {
        serverTtsOff = true;
        fallback();
        return;
      }
      const blob = await r.blob();
      cache.current.set(key, blob);
      await playNormalized(blob);
    } catch {
      fallback();
    } finally {
      setSpeakingText(null);
    }
  }

  const go = (n: number) => list.length && setIdx(((n % list.length) + list.length) % list.length);
  const Speak = ({ text, label, small = false }: { text: string; label: string; small?: boolean }) => (
    <button
      type="button"
      onClick={() => void say(text)}
      disabled={!!speakingText && speakingText !== text}
      aria-label={speakingText === text ? "음성 생성 중" : label}
      className={`${iconBtn} ${small ? "h-7 w-7" : ""}`}
    >
      {speakingText === text ? <Loader2 size={small ? 13 : 15} className="animate-spin" aria-hidden /> : <Volume2 size={small ? 13 : 15} aria-hidden />}
    </button>
  );

  const theme = word ? TTHEME[catOf(word)] : undefined;
  const lines = word?.ex ? [{ a: "", ...word.ex }] : word?.d ?? [];

  return (
    <div className="flex flex-1 flex-col overflow-hidden rounded-xl2 border border-terra bg-surface">
      <div className="flex items-center gap-2.5 px-4 py-3.5">
        <Flame size={20} className="text-terra" aria-hidden />
        <span className="font-cn text-[17px] font-semibold text-terra-dark">今日热词</span>
        <span className="text-[11px] text-muted">요즘 중국 신조어 {data?.trend.length ?? ""}개</span>
        <button
          type="button"
          onClick={() => setSearching((s) => !s)}
          aria-pressed={searching}
          aria-label="단어 검색"
          className="ml-auto flex h-8 w-8 items-center justify-center rounded-full bg-terra-soft text-terra-dark"
        >
          {searching ? <X size={15} aria-hidden /> : <Search size={15} aria-hidden />}
        </button>
      </div>
      <div className="h-[3px] bg-terra" aria-hidden />

      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto bg-ivory p-4">
        {searching && (
          <input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setIdx(0);
            }}
            placeholder="한자·병음·뜻으로 찾기 (예: 内卷, tangping, 퇴근)"
            aria-label="단어 검색"
            className="w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink placeholder:text-muted focus:border-terra focus:outline-none"
          />
        )}

        {/* 분야 */}
        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none]" role="group" aria-label="분야">
          {interests.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setCat("mine");
                setIdx(0);
              }}
              aria-pressed={cat === "mine"}
              title={`관심분야: ${interests.map((k) => INTEREST_LABEL[k]).join("·")}`}
              className={`shrink-0 rounded-full px-2.5 py-1 text-[11.5px] font-semibold transition-colors ${
                cat === "mine" ? "bg-terra text-white" : "border border-terra/25 bg-surface text-terra-dark hover:bg-terra-soft"
              }`}
            >
              ★ 내 관심 ({interests.map((k) => INTEREST_LABEL[k]).join("·")})
            </button>
          )}
          {TCATS.map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => {
                setCat(k);
                setIdx(0);
              }}
              aria-pressed={cat === k}
              className={`shrink-0 rounded-full px-2.5 py-1 text-[11.5px] font-semibold transition-colors ${
                cat === k ? "bg-terra text-white" : "border border-terra/25 bg-surface text-terra-dark hover:bg-terra-soft"
              }`}
            >
              {k !== "all" && TTHEME[k]?.e} {label}
            </button>
          ))}
        </div>

        {/* 카드 */}
        <div
          className="card-pop rounded-xl2 border border-hairline bg-surface px-4 py-4"
          onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touchX.current === null) return;
            const dx = e.changedTouches[0].clientX - touchX.current;
            touchX.current = null;
            if (Math.abs(dx) > 50) go(i + (dx < 0 ? 1 : -1));
          }}
          aria-roledescription="카드뉴스"
          aria-label={word ? `${word.h} ${i + 1}/${list.length}` : "단어 카드"}
        >
          {!data ? (
            <div className="flex flex-col items-center gap-2" aria-busy="true">
              {error ? <p className="text-sm text-terra">{error}</p> : <div className="h-8 w-24 animate-pulse rounded bg-terra-soft" />}
            </div>
          ) : !word ? (
            <p className="text-center text-sm text-muted">찾는 단어가 없어요.</p>
          ) : (
            <div className="flex flex-col items-center gap-1.5 text-center">
              <span
                className="rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white"
                style={{ background: theme ? `linear-gradient(90deg, ${theme.c1}, ${theme.c2})` : "var(--terra)" }}
              >
                {theme?.e} {TCAT_LABEL[catOf(word)] ?? "유행어"}
                {word.badge ? ` · ${word.badge}` : ""}
              </span>
              <div className="mt-1 flex items-center gap-2">
                <span lang="zh" className="font-cn text-2xl font-semibold leading-tight text-terra">
                  {word.h}
                </span>
                <Speak text={word.h} label={`${word.h} 발음 듣기`} />
              </div>
              <Pinyin text={word.p} className="font-cn text-sm" />
              <div className="text-sm font-medium text-ink">
                {word.pos && <span className="mr-1 text-[11px] text-muted">[{word.pos}]</span>}
                {word.k}
              </div>
              {word.note && (
                <p className="text-[12.5px] leading-relaxed text-bodytx" dangerouslySetInnerHTML={{ __html: word.note }} />
              )}

              {lines.length > 0 && (
                <div className="mt-1 w-full space-y-1.5 rounded-lg bg-ivory px-2.5 py-2 text-left">
                  <p className="text-[10.5px] font-bold text-muted">예시 문장{lines.length > 1 ? " · 대화" : ""}</p>
                  {lines.slice(0, 4).map((l, li) => (
                    <div key={li} className="flex items-start gap-2">
                      {l.a && <b className="mt-0.5 w-4 shrink-0 text-[11px] text-terra-dark">{l.a}</b>}
                      <div className="min-w-0 flex-1">
                        <p lang="zh" className="font-cn text-[14px] leading-snug text-ink">
                          {l.z}
                        </p>
                        <Pinyin text={l.p} className="block text-[11.5px] leading-snug" />
                        <p className="text-[11.5px] leading-snug text-bodytx">{l.k}</p>
                      </div>
                      <Speak small text={l.z} label="예문 듣기" />
                    </div>
                  ))}
                </div>
              )}

              {speakingText && (
                <p role="status" className="flex items-center gap-1.5 rounded-full bg-terra-soft px-3 py-1 text-[11.5px] font-semibold text-terra-dark">
                  <Loader2 size={12} className="animate-spin" aria-hidden /> 성우 음성을 만드는 중이에요… 2~4초 걸려요
                </p>
              )}

              <div className="mt-1 flex items-center gap-1.5" role="group" aria-label="성우 성별">
                <span className="text-[11px] text-muted">성우</span>
                {(
                  [
                    ["female", "여"],
                    ["male", "남"],
                  ] as const
                ).map(([g, label]) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGender(g)}
                    aria-pressed={gender === g}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      gender === g ? "bg-terra text-white" : "border border-hairline bg-surface text-bodytx hover:bg-terra-soft"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {list.length > 1 && (
                <div className="mt-2 flex items-center justify-center gap-3">
                  <button type="button" onClick={() => go(i - 1)} aria-label="이전 단어" className={`${iconBtn} h-7 w-7`}>
                    <ChevronLeft size={15} aria-hidden />
                  </button>
                  <span className="text-[11.5px] font-semibold tabular-nums text-muted">
                    {i + 1} / {list.length}
                  </span>
                  <button type="button" onClick={() => go(i + 1)} aria-label="다음 단어" className={`${iconBtn} h-7 w-7`}>
                    <ChevronRight size={15} aria-hidden />
                  </button>
                </div>
              )}
              {list.length > 1 && <p className="text-[10.5px] text-muted">옆으로 밀어서 넘겨 보세요</p>}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => word && router.push(`/hotword-practice?h=${encodeURIComponent(word.h)}`)}
          disabled={!word}
          className="mt-auto flex min-h-12 w-full items-center justify-center gap-2 rounded-lg border border-terra bg-gradient-to-b from-white to-terra-soft text-sm font-semibold text-terra transition-transform hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-50"
        >
          이 단어로 연습해 볼까요!
          <ArrowRight size={16} aria-hidden />
        </button>
      </div>
    </div>
  );
}
