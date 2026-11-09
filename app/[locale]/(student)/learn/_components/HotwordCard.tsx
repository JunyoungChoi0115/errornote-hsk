"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Flame,
  RefreshCw,
  ThumbsDown,
  ThumbsUp,
  Volume2,
  Loader2,
} from "lucide-react";
import { useRouter } from "@/i18n/routing";
import { pinyinToneParts, toneTextClass } from "@/lib/pinyin-tone";
import { playNormalized } from "@/lib/normalize-audio";
import { speak as browserSpeak, ttsSupported } from "@/lib/hsk-practice/tts";

// 서버 음성(ElevenLabs)이 꺼져 있으면(키 미설정 503 등) 한 번 확인한 뒤로는 바로 브라우저 음성으로 읽는다.
let serverTtsOff = false;
const zhOnly = (t: string) => t.replace(/[\uac00-\ud7a3a-zA-Z]+/g, " ").replace(/\s+/g, " ").trim();
import type { Hotword, HotwordVote } from "@/types/hotwords";
import type { CustomHotword } from "@/lib/hotword-custom";

// 今日热词 대시보드 카드 (docs/dashboard-features.md §2 · B 개편).
// 카테고리 선택기(B-1) + 한자·병음(성조색)·뜻(B-2) + 새로고침·스피커(B-4) +
// 좋았어요/비추(자동 큐레이션) + 입장(문장으로 표현). card-pop hover 는 내부 요소만(바깥 큰 카드는 제외 — 정신없음) + a11y(E).

// UI 카테고리 → DB enum 리맵(시사=society, 문화=daily). custom 은 즉석 생성.
const UI_CATEGORIES = [
  { key: "society", label: "시사" },
  { key: "economy", label: "경제" },
  { key: "entertainment", label: "연예" },
  { key: "daily", label: "문화" },
  { key: "game", label: "게임" },
  { key: "meme", label: "밈" },
  { key: "custom", label: "직접 입력" },
] as const;
type UiCategoryKey = (typeof UI_CATEGORIES)[number]["key"];
type EnumCategory = Exclude<UiCategoryKey, "custom">;

function labelOf(key: UiCategoryKey): string {
  return UI_CATEGORIES.find((c) => c.key === key)?.label ?? "밈";
}

interface DisplayWord {
  id: string | null; // 풀 단어면 id, 직접입력이면 null
  term: string;
  pinyin: string;
  meaning: string;
  example: string;
  /** 예문 병음·뜻(운영자가 넣은 값) */
  examplePinyin?: string;
  exampleMeaning?: string;
  categoryKey: UiCategoryKey;
}

type DeckHotword = Hotword & { examplePinyin?: string | null; exampleMeaning?: string | null };

function fromHotword(h: DeckHotword): DisplayWord {
  return {
    id: h.id,
    term: h.term,
    pinyin: h.pinyin ?? "",
    meaning: h.meaning ?? "",
    example: h.example ?? "",
    examplePinyin: h.examplePinyin ?? undefined,
    exampleMeaning: h.exampleMeaning ?? undefined,
    categoryKey: h.category,
  };
}
function fromCustom(c: CustomHotword): DisplayWord {
  return { id: null, term: c.term, pinyin: c.pinyin, meaning: c.meaning, example: c.example, categoryKey: "custom" };
}

const voteBtn =
  "flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-colors disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-terra/50 focus-visible:ring-offset-1";
const iconBtn =
  "flex h-8 w-8 items-center justify-center rounded-full border border-hairline bg-surface text-bodytx transition-colors hover:bg-terra-soft hover:text-terra-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-terra/50";

export default function HotwordCard({
  hotword,
  chapterId = 1,
  aiOn = true,
}: {
  hotword: Hotword | null;
  chapterId?: number | string;
  /** AI 키가 없으면(무료 모드) 작문 워크스페이스 대신 무료 단어 연습으로 보낸다 */
  aiOn?: boolean;
}) {
  const router = useRouter();

  // 카드뉴스 덱 — 옆으로 넘겨 보는 단어 카드들. 지금 보이는 카드가 word.
  const [deck, setDeck] = useState<DisplayWord[]>(hotword ? [fromHotword(hotword)] : []);
  const [idx, setIdx] = useState(0);
  const word: DisplayWord | null = deck[idx] ?? null;
  const scroller = useRef<HTMLDivElement | null>(null);
  // 단어 하나를 덱에 넣고 그 카드로 이동(이미 있으면 그 카드로)
  function setWord(w: DisplayWord | null) {
    if (!w) {
      setDeck([]);
      setIdx(0);
      return;
    }
    const i = deck.findIndex((x) => x.id && x.id === w.id);
    if (i >= 0) {
      goTo(i);
      return;
    }
    setDeck([...deck, w]);
    setIdx(deck.length);
    requestAnimationFrame(() => scrollToCard(deck.length));
  }
  function scrollToCard(i: number) {
    const el = scroller.current;
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  }
  function goTo(i: number) {
    const n = Math.max(0, Math.min(i, deck.length - 1));
    setIdx(n);
    scrollToCard(n);
  }
  // 손가락으로 넘기면 보이는 카드 번호를 따라간다
  function onScroll() {
    const el = scroller.current;
    if (!el || !el.clientWidth) return;
    const n = Math.round(el.scrollLeft / el.clientWidth);
    if (n !== idx && n >= 0 && n < deck.length) setIdx(n);
  }
  const [uiCategory, setUiCategory] = useState<UiCategoryKey>(hotword?.category ?? "society");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [customTopic, setCustomTopic] = useState("");
  const [lastTopic, setLastTopic] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [voted, setVoted] = useState<HotwordVote | null>(null);
  const [busy, setBusy] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  // 지금 음성을 만드는 중인 글(단어/예문) — 버튼에 "생성 중" 표시
  const [speakingText, setSpeakingText] = useState<string | null>(null);
  const audioCache = useRef<Map<string, Blob>>(new Map());
  // 예문 병음·뜻(서버에서 생성, 예문별 캐시)
  const [gloss, setGloss] = useState<Record<string, { pinyin: string; meaning: string } | null>>({});
  // 발음 성우 성별 — 이용자 선택(기본 여성). speak() 가 서버에 전달해 해당 성별 풀에서 랜덤.
  const [voiceGender, setVoiceGender] = useState<"female" | "male">("female");
  const seenIds = useRef<string[]>(hotword ? [hotword.id] : []);
  const impressed = useRef<Set<string>>(new Set());

  // 발음 재생 — ElevenLabs(서버 /api/tts). 한글은 서버에서 걸러 중국어만 읽는다.
  // voice:'bright' → 서버가 밝은 하이톤 풀에서 랜덤으로 골라 합성한다.
  // 성우마다 볼륨이 제각각이라, 재생은 playNormalized 로 라우드니스 정규화 + 부스트해서
  // 항상 같은 높낮이로, 크게 들리게 한다.
  async function speak(text: string) {
    if (speaking) return;
    // 서버 음성이 없다는 걸 이미 알면 클릭 즉시(사용자 동작 안에서) 브라우저 음성으로 — 모바일 자동재생 제한 회피
    if (serverTtsOff) {
      if (ttsSupported()) browserSpeak(zhOnly(text) || text, voiceGender);
      return;
    }
    // 한 번 만든 음성은 기억해 두고 다시 누르면 바로 재생
    const key = `${voiceGender}:${text}`;
    const cached = audioCache.current.get(key);
    if (cached) {
      try {
        await playNormalized(cached);
        return;
      } catch {
        /* 아래에서 새로 만든다 */
      }
    }
    setSpeaking(true);
    setSpeakingText(text);
    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, voice: "bright", gender: voiceGender }),
      });
      if (!res.ok) {
        // 미설정(503)·한도 초과 등 → 브라우저 음성으로 대신 읽기
        serverTtsOff = true;
        if (ttsSupported()) browserSpeak(zhOnly(text) || text, voiceGender);
        return;
      }
      const blob = await res.blob();
      audioCache.current.set(key, blob);
      await playNormalized(blob);
    } catch {
      // 네트워크·디코딩 실패도 브라우저 음성으로
      if (ttsSupported()) browserSpeak(zhOnly(text) || text, voiceGender);
    } finally {
      setSpeaking(false);
      setSpeakingText(null);
    }
  }

  // 예문이 바뀌면 병음·뜻을 받아 온다(실패하면 예문만 보여 준다).
  const example = word?.example ?? "";
  const storedGloss = !!word?.examplePinyin;
  useEffect(() => {
    if (!example || storedGloss || example in gloss) return;
    let alive = true;
    void (async () => {
      try {
        const r = await fetch("/api/hotwords/example-gloss", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: example }),
        });
        const j = r.ok ? await r.json() : null;
        if (alive) setGloss((g) => ({ ...g, [example]: j?.pinyin ? { pinyin: j.pinyin, meaning: j.meaning } : null }));
      } catch {
        if (alive) setGloss((g) => ({ ...g, [example]: null }));
      }
    })();
    return () => {
      alive = false;
    };
  }, [example, storedGloss]); // eslint-disable-line react-hooks/exhaustive-deps

  // 카드가 바뀌면 투표 표시는 초기화
  useEffect(() => {
    setVoted(null); // eslint-disable-line react-hooks/set-state-in-effect
  }, [idx]);

  // 처음: 오늘의 단어 + 최신 단어들로 덱을 채운다(카드뉴스처럼 넘겨 보기)
  useEffect(() => {
    void (async () => {
      try {
        const r = await fetch("/api/hotwords/deck");
        const j = (await r.json()) as { items?: DeckHotword[] };
        if (!r.ok || !j.items?.length) return;
        setDeck((d) => {
          // 이미 있는 카드(오늘의 단어)는 예문 병음·뜻이 담긴 덱 버전으로 바꾸고, 나머지는 뒤에 붙인다
          const byId = new Map(j.items!.map((h) => [h.id, fromHotword(h)] as const));
          const have = new Set(d.map((x) => x.id));
          return [...d.map((x) => (x.id && byId.has(x.id) ? byId.get(x.id)! : x)), ...j.items!.filter((h) => !have.has(h.id)).map(fromHotword)];
        });
      } catch {
        /* 덱을 못 받아도 오늘의 단어 1장은 보인다 */
      }
    })();
  }, []);

  // 고유 노출 집계 — 풀 단어가 바뀔 때마다 1회(멱등).
  useEffect(() => {
    const id = word?.id;
    if (!id || impressed.current.has(id)) return;
    impressed.current.add(id);
    void fetch("/api/hotwords/impression", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hotwordId: id }),
    }).catch(() => {});
  }, [word?.id]);

  async function loadCategory(cat: EnumCategory, exclude: string[]) {
    setLoading(true);
    setError(null);
    setVoted(null);
    try {
      const res = await fetch(
        `/api/hotwords/by-category?category=${cat}&exclude=${encodeURIComponent(exclude.join(","))}`,
      );
      const json = (await res.json()) as { hotword: Hotword | null; error?: string };
      if (!res.ok) throw new Error(json.error ?? "조회 실패");
      if (!json.hotword) {
        setError("이 카테고리에 준비된 단어가 아직 없어요.");
        return;
      }
      seenIds.current.push(json.hotword.id);
      setWord(fromHotword(json.hotword));
    } catch (e) {
      setError(e instanceof Error ? e.message : "조회 실패");
    } finally {
      setLoading(false);
    }
  }

  async function loadCustom(topic: string) {
    const t = topic.trim();
    if (!t) return;
    setLoading(true);
    setError(null);
    setVoted(null);
    setLastTopic(t);
    try {
      const res = await fetch("/api/hotwords/custom", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: t }),
      });
      const json = (await res.json()) as { hotword: CustomHotword; error?: string };
      if (!res.ok) throw new Error(json.error ?? "생성 실패");
      setWord(fromCustom(json.hotword));
    } catch (e) {
      setError(e instanceof Error ? e.message : "생성 실패");
    } finally {
      setLoading(false);
    }
  }

  function selectCategory(key: UiCategoryKey) {
    setUiCategory(key);
    setPickerOpen(false);
    if (key === "custom") {
      // 직접입력은 아래 입력창을 노출(즉시 생성 X).
      setWord(null);
      return;
    }
    seenIds.current = [];
    void loadDeck(key);
  }

  // 카테고리 덱(여러 장) — 없으면 예전처럼 1장 조회로 폴백
  async function loadDeck(cat: EnumCategory) {
    setLoading(true);
    setError(null);
    try {
      const r = await fetch(`/api/hotwords/deck?category=${cat}`);
      const j = (await r.json()) as { items?: DeckHotword[] };
      if (r.ok && j.items?.length) {
        setDeck(j.items.map(fromHotword));
        setIdx(0);
        requestAnimationFrame(() => scroller.current?.scrollTo({ left: 0 }));
        return;
      }
    } catch {
      /* 폴백 */
    } finally {
      setLoading(false);
    }
    setDeck([]);
    setIdx(0);
    void loadCategory(cat, []);
  }

  function refresh() {
    if (!word) return;
    // 다음 카드가 있으면 넘기고, 마지막이면 새 단어를 더 불러온다
    if (idx < deck.length - 1) {
      goTo(idx + 1);
      return;
    }
    if (word.categoryKey === "custom") {
      if (lastTopic) void loadCustom(lastTopic);
      return;
    }
    const shown = deck.map((d) => d.id).filter((x): x is string => !!x);
    void loadCategory(word.categoryKey as EnumCategory, [...new Set([...seenIds.current, ...shown])]);
  }

  async function vote(v: HotwordVote) {
    if (busy || !word?.id) return;
    setBusy(true);
    setVoted(v);
    try {
      await fetch("/api/hotwords/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hotwordId: word.id, vote: v }),
      });
    } catch {
      /* 큐레이션 신호 실패는 학습을 막지 않는다 */
    } finally {
      setBusy(false);
    }
  }

  function enter() {
    if (!word) return;
    if (!aiOn && word.id) {
      router.push(`/hotword-practice?id=${word.id}`);
      return;
    }
    if (word.id) {
      router.push(`/learn/${chapterId}?mode=hotword&hotwordId=${word.id}`);
      return;
    }
    const q = new URLSearchParams({
      mode: "hotword",
      term: word.term,
      category: "custom",
    });
    if (word.pinyin) q.set("pinyin", word.pinyin);
    if (word.meaning) q.set("meaning", word.meaning);
    if (word.example) q.set("example", word.example);
    router.push(`/learn/${chapterId}?${q.toString()}`);
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden rounded-xl2 border border-terra bg-surface">
      {/* 헤더 — 카테고리 칩(클릭 시 선택기 토글) */}
      <div className="flex items-center gap-2.5 px-4 py-3.5">
        <Flame size={20} className="text-terra" aria-hidden />
        <span className="font-cn text-[17px] font-semibold text-terra-dark">今日热词</span>
        <button
          type="button"
          onClick={() => setPickerOpen((o) => !o)}
          aria-expanded={pickerOpen}
          aria-label={`카테고리 선택 (현재 ${labelOf(uiCategory)})`}
          className="card-pop ml-auto inline-flex items-center gap-1 rounded-full bg-terra-soft px-2.5 py-1 text-[11px] font-bold text-terra-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-terra/50"
        >
          {labelOf(uiCategory)}
          <ChevronDown size={12} aria-hidden className={pickerOpen ? "rotate-180 transition-transform" : "transition-transform"} />
        </button>
      </div>
      <div className="h-[3px] bg-terra" aria-hidden />

      <div className="flex flex-1 flex-col gap-3.5 bg-ivory p-4">
        {/* 카테고리 선택기 */}
        {pickerOpen && (
          <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="카테고리">
            {UI_CATEGORIES.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => selectCategory(c.key)}
                aria-pressed={uiCategory === c.key}
                className={`card-pop rounded-lg py-1.5 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-terra/50 ${
                  uiCategory === c.key
                    ? "bg-terra text-white"
                    : "border border-terra/25 bg-surface text-terra-dark hover:bg-terra-soft"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        )}

        {/* 직접입력 입력창 */}
        {uiCategory === "custom" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void loadCustom(customTopic);
            }}
            className="flex gap-2"
          >
            <input
              value={customTopic}
              onChange={(e) => setCustomTopic(e.target.value.slice(0, 40))}
              placeholder="관심 주제 (예: 축구, K-POP)"
              aria-label="관심 주제 입력"
              className="min-w-0 flex-1 rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink placeholder:text-muted focus:border-terra focus:outline-none focus:ring-1 focus:ring-terra"
            />
            <button
              type="submit"
              disabled={loading || !customTopic.trim()}
              className="shrink-0 rounded-lg bg-terra px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
            >
              생성
            </button>
          </form>
        )}

        <div className="text-[11px] font-semibold text-muted">오늘 뜨는 표현</div>

        {/* 단어 타일 — 한자 + 병음(성조색) + 뜻 (B-2) */}
        <div className="card-pop rounded-xl2 border border-hairline bg-surface px-3 py-4">
          {loading ? (
            <div className="flex flex-col items-center gap-2" aria-busy="true">
              <div className="h-8 w-24 animate-pulse rounded bg-terra-soft" />
              <div className="h-3 w-32 animate-pulse rounded bg-hairline" />
              <div className="h-3 w-40 animate-pulse rounded bg-hairline" />
            </div>
          ) : deck.length ? (
            <div>
              <div
                ref={scroller}
                onScroll={onScroll}
                className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                aria-roledescription="카드뉴스"
                aria-label={`오늘의 단어 ${idx + 1}/${deck.length}`}
              >
                {deck.map((w, wi) => (
                  <div key={`${w.id ?? w.term}-${wi}`} className="w-full shrink-0 snap-center px-1" aria-hidden={wi !== idx}>
            <div className="flex flex-col items-center gap-1.5 text-center">
              <div className="flex items-center gap-2">
                <span lang="zh" className="font-cn text-2xl font-semibold leading-tight text-terra">
                  {w.term}
                </span>
                <button
                  type="button"
                  onClick={() => speak(w.term)}
                  disabled={speaking}
                  aria-label={speakingText === w.term ? "음성 생성 중" : `단어 ${w.term} 발음 듣기`}
                  title="단어 발음 듣기"
                  className={`${iconBtn} disabled:opacity-50`}
                >
                  {speakingText === w.term ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <Volume2 size={15} aria-hidden />}
                </button>
                <button
                  type="button"
                  onClick={refresh}
                  disabled={loading}
                  aria-label="다른 단어 보기"
                  title="새로고침"
                  className={iconBtn}
                >
                  <RefreshCw size={15} aria-hidden />
                </button>
              </div>
              {w.pinyin && (
                <div lang="zh" className="font-cn text-sm">
                  {pinyinToneParts(w.pinyin).map((p, i) => (
                    <span key={i} className={toneTextClass(p.tone)}>
                      {p.text}
                    </span>
                  ))}
                </div>
              )}
              {w.meaning && <div className="text-sm font-medium text-bodytx">{w.meaning}</div>}
              {/* 예문 — 단어를 포함한 문장 + 예문 전용 재생 버튼(단어/예문 독립 재생). */}
              {w.example && (
                <div className="mt-1 flex w-full items-center justify-center gap-2 rounded-lg bg-ivory px-2.5 py-1.5">
                  <div className="min-w-0">
                    <p lang="zh" className="font-cn text-sm leading-relaxed text-ink">{w.example}</p>
                    {(() => {
                      const g = w.examplePinyin ? { pinyin: w.examplePinyin, meaning: w.exampleMeaning ?? "" } : gloss[w.example];
                      return g ? (
                        <>
                          <p lang="zh-Latn" className="mt-0.5 text-[12px] leading-snug">
                            {pinyinToneParts(g.pinyin).map((p, i) => (
                              <span key={i} className={toneTextClass(p.tone)}>
                                {p.text}
                              </span>
                            ))}
                          </p>
                          {g.meaning && <p className="mt-0.5 text-[12px] leading-snug text-bodytx">{g.meaning}</p>}
                        </>
                      ) : null;
                    })()}
                    {w.examplePinyin || gloss[w.example] ? null : !(w.example in gloss) ? (
                      <p className="mt-0.5 h-3 w-40 animate-pulse rounded bg-hairline" aria-label="병음·뜻 불러오는 중" />
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => speak(w.example)}
                    disabled={speaking}
                    aria-label={speakingText === w.example ? "음성 생성 중" : "예문 발음 듣기"}
                    title="예문 듣기"
                    className={`${iconBtn} h-7 w-7 shrink-0 disabled:opacity-50`}
                  >
                    {speakingText === w.example ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <Volume2 size={14} aria-hidden />}
                  </button>
                </div>
              )}
              {/* 음성 생성 대기 안내 — 성우 음성은 처음 만들 때 2~4초 걸린다(두 번째부터는 바로 재생) */}
              {(speakingText === w.term || speakingText === w.example) && (
                <p role="status" className="flex items-center gap-1.5 rounded-full bg-terra-soft px-3 py-1 text-[11.5px] font-semibold text-terra-dark">
                  <Loader2 size={12} className="animate-spin" aria-hidden /> 성우 음성을 만드는 중이에요… 2~4초 걸려요
                </p>
              )}
              {/* 성우 성별 선택 — 여/남. 선택한 성별 풀에서 재생 시 랜덤으로 고른다. */}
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
                    onClick={() => setVoiceGender(g)}
                    aria-pressed={voiceGender === g}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-terra/50 ${
                      voiceGender === g
                        ? "bg-terra text-white"
                        : "border border-hairline bg-surface text-bodytx hover:bg-terra-soft"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
                  </div>
                ))}
              </div>
              {deck.length > 1 && (
                <div className="mt-3 flex items-center justify-center gap-3">
                  <button type="button" onClick={() => goTo(idx - 1)} disabled={idx === 0} aria-label="이전 단어" className={`${iconBtn} h-7 w-7 disabled:opacity-30`}>
                    <ChevronLeft size={15} aria-hidden />
                  </button>
                  <div className="flex items-center gap-1" aria-hidden>
                    {deck.slice(0, 12).map((_, di) => (
                      <span key={di} className={`h-1.5 rounded-full transition-all ${di === idx ? "w-4 bg-terra" : "w-1.5 bg-terra/25"}`} />
                    ))}
                  </div>
                  <span className="text-[11px] font-semibold tabular-nums text-muted">
                    {idx + 1}/{deck.length}
                  </span>
                  <button type="button" onClick={() => refresh()} aria-label="다음 단어" className={`${iconBtn} h-7 w-7`}>
                    <ChevronRight size={15} aria-hidden />
                  </button>
                </div>
              )}
              {deck.length > 1 && <p className="mt-1 text-center text-[10.5px] text-muted">옆으로 밀어서 다음 단어를 넘겨 보세요</p>}
            </div>
          ) : (
            <p className="text-center text-sm text-muted">
              {uiCategory === "custom" ? "관심 주제를 입력해 보세요." : "단어를 준비 중이에요."}
            </p>
          )}
          {error && <p className="mt-2 text-center text-xs text-terra">{error}</p>}
        </div>

        {/* 좋았어요 / 비추 — 풀 단어만(자동 큐레이션) */}
        {word?.id && (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => vote("like")}
              disabled={busy}
              aria-pressed={voted === "like"}
              aria-label="좋았어요"
              className={`${voteBtn} ${
                voted === "like" ? "bg-jade text-white" : "border border-jade/30 bg-surface text-jade-dark hover:bg-jade-soft"
              }`}
            >
              <ThumbsUp size={13} aria-hidden /> 좋았어요
            </button>
            <button
              type="button"
              onClick={() => vote("dislike")}
              disabled={busy}
              aria-pressed={voted === "dislike"}
              aria-label="비추"
              className={`${voteBtn} ${
                voted === "dislike" ? "bg-terra text-white" : "border border-terra/30 bg-surface text-terra-dark hover:bg-terra-soft"
              }`}
            >
              <ThumbsDown size={13} aria-hidden /> 비추
            </button>
          </div>
        )}

        {/* 입장 — 문장으로 표현해 볼까요! (B-3) */}
        <button
          type="button"
          onClick={enter}
          disabled={!word}
          className="mt-auto flex min-h-12 w-full items-center justify-center gap-2 rounded-lg border border-terra bg-gradient-to-b from-white to-terra-soft text-sm font-semibold text-terra transition-transform hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-50 disabled:hover:translate-y-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-terra/60 focus-visible:ring-offset-2 focus-visible:ring-offset-ivory"
        >
          문장으로 표현해 볼까요!
          <ArrowRight size={16} aria-hidden />
        </button>
      </div>
    </div>
  );
}
