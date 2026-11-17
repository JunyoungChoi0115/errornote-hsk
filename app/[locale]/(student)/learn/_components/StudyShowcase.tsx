"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ArrowRight, BookOpenText, ChevronLeft, ChevronRight, Flame, Library, Pause, Play } from "lucide-react";
import { useLocale } from "next-intl";
import { Link } from "@/i18n/routing";
import { txFor } from "@/lib/ui-i18n";
import { useHskData } from "@/lib/hsk-practice/data";
import { catOf, IDIOM_LABEL, IDIOM_THEME, TCAT_LABEL, TTHEME, XHS_HOOKS } from "@/lib/hsk-practice/constants";
import type { IdiomItem, TrendItem } from "@/lib/hsk-practice/types";
import IdiomArt from "@/components/learn/art/IdiomArt";
import TrendArt from "@/components/learn/art/TrendArt";
import WordSheet, { type SheetWord } from "@/components/learn/WordSheet";
import { GRAMMAR_RULES, type GrammarRule } from "@/lib/hsk-practice/grammar-check";
import { CONCEPT_UNITS } from "@/lib/hsk-practice/concepts";

// 홈 '핵심 학습' — [사자성어 | 신조어 | 문법] 탭. 탭마다 오늘의 카드 5장을 자동으로 넘겨 보여 주고(‹ › 로 직접 넘기기도),
// 문법 탭은 '한국인이 자주 틀리는 문법'(작문 검사 규칙) 카드 + 문법 노트 8편 목록(이어 읽기).

export const GRAMMAR_LAST_KEY = "en-grammar-last-v1";
const TAB_KEY = "en-showcase-tab-v1";
type Tab = "idiom" | "trend" | "grammar";
const PER_DAY = 5;
const SLIDE_MS = 5000;

function daySeed() {
  const d = new Date();
  return d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate();
}
function todays<T>(a: T[], salt: number, n: number): T[] {
  const r = [...a];
  let x = daySeed() * 7919 + salt;
  for (let i = r.length - 1; i > 0; i--) {
    x = (x * 1103515245 + 12345) & 0x7fffffff;
    const j = x % (i + 1);
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r.slice(0, n);
}
const plain = (html?: string) => (html ?? "").replace(/<[^>]+>/g, "");

/** 자동으로 옆으로 넘어가는 카드 묶음. 손가락으로 밀거나 마우스를 올리면 멈추고, 화면 밖이면 쉬어 간다. */
function AutoDeck({ label, slides, accent, pause = false, manual = false, single = false }: { label: string; slides: ReactNode[]; accent: string; pause?: boolean; /** 자동으로 넘기지 않음 */ manual?: boolean; /** 넓은 화면에서도 1장씩 */ single?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [idx, setIdx] = useState(0);
  const [hold, setHold] = useState(false); // 사용자가 만지는 중
  const [stopped, setStopped] = useState(false); // 일시정지 버튼
  const [seen, setSeen] = useState(false); // 화면 안에 있는지
  const [reduced, setReduced] = useState(false);
  const resume = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setReduced(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);
    const el = box.current;
    if (!el) return;
    // 지금 보이는 카드 중 맨 왼쪽 것을 현재 카드로(PC·태블릿은 2장씩 보인다)
    const vis = new Set<number>();
    const io = new IntersectionObserver(
      (es) => {
        es.forEach((e) => {
          const n = Number((e.target as HTMLElement).dataset.i);
          if (e.isIntersecting) vis.add(n);
          else vis.delete(n);
        });
        if (vis.size) setIdx(Math.min(...vis));
      },
      { root: el, threshold: 0.6 },
    );
    el.querySelectorAll("[data-i]").forEach((s) => io.observe(s));
    const onScreen = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.35 });
    onScreen.observe(el);
    return () => {
      io.disconnect();
      onScreen.disconnect();
    };
  }, [slides.length]);

  const go = (i: number) => {
    const el = box.current;
    if (!el) return;
    const s = el.querySelectorAll<HTMLElement>("[data-i]")[i];
    el.scrollTo({ left: s ? s.offsetLeft - el.offsetLeft : i * el.clientWidth, behavior: reduced ? "auto" : "smooth" });
  };
  const running = !manual && seen && !hold && !stopped && !pause && !reduced && slides.length > 1;

  useEffect(() => {
    if (!running) return;
    const t = setTimeout(() => {
      if (document.visibilityState === "visible") go((idx + 1) % slides.length);
    }, SLIDE_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, idx, slides.length]);

  const touch = () => {
    setHold(true);
    if (resume.current) clearTimeout(resume.current);
    resume.current = setTimeout(() => setHold(false), 8000);
  };
  useEffect(() => () => void (resume.current && clearTimeout(resume.current)), []);

  return (
    <div
      className={`relative ${running ? "" : "cn-paused"}`}
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHold(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setHold(false)}
      onTouchStart={touch}
      onFocus={() => setHold(true)}
      onBlur={() => setHold(false)}
    >
      <div className="relative">
        {/* 휴대폰 1장, 태블릿 2장, PC(今日热词와 반반 나눠 쓰는 칸)는 1장씩 */}
        <div ref={box} className="hsk-hsnap rounded-xl3" style={{ gap: 0 }}>
          {slides.map((s, i) => (
            <div key={i} data-i={i} aria-roledescription="slide" aria-label={`${i + 1} / ${slides.length}`} className={single ? "min-w-0" : "min-w-0 md:basis-1/2! md:snap-start! md:px-1.5 md:first:pl-0 md:last:pr-0 lg:basis-full! lg:px-0!"}>
              {s}
            </div>
          ))}
        </div>
      </div>
      <div className="mt-2 flex items-center gap-1.5">
        <button
          type="button"
          aria-label="이전 카드"
          onClick={() => {
            touch();
            go((idx - 1 + slides.length) % slides.length);
          }}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-hairline bg-surface text-ink hover:bg-surface-2"
        >
          <ChevronLeft size={15} aria-hidden />
        </button>
        {slides.map((_, i) => (
          <button
            key={i}
            type="button"
            aria-label={`${i + 1}번째 카드`}
            aria-current={i === idx}
            onClick={() => go(i)}
            className={`relative h-1.5 overflow-hidden rounded-full bg-hairline transition-all ${i === idx ? "w-8" : "w-3"}`}
          >
            {i === idx && <span key={`${idx}-${running}`} className="cn-dot-fill absolute inset-0 rounded-full" style={{ background: accent }} />}
          </button>
        ))}
        <button
          type="button"
          aria-label="다음 카드"
          onClick={() => {
            touch();
            go((idx + 1) % slides.length);
          }}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-hairline bg-surface text-ink hover:bg-surface-2"
        >
          <ChevronRight size={15} aria-hidden />
        </button>
        {!manual && (
        <button
          type="button"
          onClick={() => setStopped((v) => !v)}
          aria-label={stopped ? "자동 넘김 켜기" : "자동 넘김 멈추기"}
          className="ml-auto flex h-6 w-6 items-center justify-center rounded-full text-muted hover:bg-ivory hover:text-ink"
        >
          {stopped ? <Play size={12} aria-hidden /> : <Pause size={12} aria-hidden />}
        </button>
        )}
      </div>
    </div>
  );
}

function IdiomSlide({ it, i, n, tx, onOpen }: { it: IdiomItem; i: number; n: number; tx: ReturnType<typeof txFor>; onOpen: () => void }) {
  const th = IDIOM_THEME[it.cat] ?? { c1: "#3f6fc0", c2: "#9db8ea", e: "📚" };
  const ex = it.ex?.[0];
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`${it.h} 설명 보고 연습하기`}
      className="block h-full w-full overflow-hidden rounded-xl3 border border-hairline bg-surface text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-seal/60"
    >
      <div className="relative">
        <IdiomArt h={it.h} className="block aspect-[5/3] w-full" />
        <span className="absolute left-2.5 top-2.5 rounded-full px-2 py-0.5 text-[11px] font-bold text-white shadow-sm" style={{ background: th.c1 }}>
          {th.e} {IDIOM_LABEL[it.cat]}
        </span>
        <span className="absolute right-2.5 top-2.5 rounded-full bg-black/45 px-2 py-0.5 text-[11px] font-bold tabular-nums text-white">
          {i + 1}/{n}
        </span>
      </div>
      <div className="space-y-1 p-3.5">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <p lang="zh" className="font-cn text-[24px] font-bold leading-tight tracking-wide text-ink">
            {it.h}
          </p>
          <p className="text-[12.5px] text-bodytx">{it.p}</p>
        </div>
        <p className="text-[12px] text-muted">{tx("직역", "Literally", "直译")} · {it.k}</p>
        <p className="line-clamp-2 text-[13.5px] font-semibold leading-snug" style={{ color: th.c1 }}>
          {it.note}
        </p>
        {ex && (
          <p lang="zh" className="line-clamp-1 border-l-2 pl-2 font-cn text-[12.5px] text-bodytx" style={{ borderColor: th.c2 }}>
            {ex.z}
          </p>
        )}
      </div>
      <span className="block px-3.5 pb-3 text-[12px] font-bold" style={{ color: th.c1 }}>
        👆 눌러서 설명 보고 연습하기
      </span>
    </button>
  );
}

function TrendSlide({ t, i, n, hook, tx, onOpen }: { t: TrendItem; i: number; n: number; hook: string; tx: ReturnType<typeof txFor>; onOpen: () => void }) {
  const cat = catOf(t);
  const th = TTHEME[cat] ?? { c1: "#ec6440", c2: "#ffab8c", e: "🔥" };
  const ex = t.ex?.z ?? t.d?.find((l) => l.z.includes(t.h))?.z ?? t.d?.[0]?.z;
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-xl3 border border-hairline bg-surface">
      <button type="button" onClick={onOpen} aria-label={`${t.h} 설명 보고 연습하기`} className="relative block w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-seal/60">
        <TrendArt h={t.h} c1={th.c1} c2={th.c2} e={th.e} className="block aspect-[5/3] w-full" />
        <span className="absolute left-2.5 top-2.5 rounded-full px-2 py-0.5 text-[11px] font-bold text-white shadow-sm" style={{ background: th.c1 }}>
          {th.e} {TCAT_LABEL[cat] ?? tx("신조어", "Buzzword", "新词")}
        </span>
        <span className="absolute right-2.5 top-2.5 rounded-full bg-black/45 px-2 py-0.5 text-[11px] font-bold tabular-nums text-white">
          {i + 1}/{n}
        </span>
        <span className="absolute inset-x-2.5 bottom-2 truncate rounded-lg bg-white/85 px-2 py-0.5 text-center text-[11.5px] font-bold text-ink">{hook}</span>
      </button>
      <div className="flex flex-1 flex-col space-y-1 p-3.5">
        <button type="button" onClick={onOpen} className="flex flex-wrap items-baseline gap-x-2 text-left">
          <p lang="zh" className="font-cn text-[24px] font-bold leading-tight text-ink">
            {t.h}
          </p>
          <p className="text-[12.5px] text-bodytx">{t.p}</p>
        </button>
        <p className="line-clamp-2 text-[13.5px] font-semibold leading-snug" style={{ color: th.c1 }}>
          {plain(t.k)}
        </p>
        {ex && (
          <p lang="zh" className="line-clamp-1 border-l-2 pl-2 font-cn text-[12.5px] text-bodytx" style={{ borderColor: th.c2 }}>
            {ex}
          </p>
        )}
        <div className="mt-auto flex flex-wrap gap-x-4 pt-1">
          <button type="button" onClick={onOpen} className="inline-flex items-center gap-1 text-[12.5px] font-bold" style={{ color: th.c1 }}>
            👆 {tx("설명 보고 연습하기", "Learn & practice", "学习并练习")}
          </button>
          <Link href={`/hotword-practice?h=${encodeURIComponent(t.h)}`} className="inline-flex items-center gap-1 text-[12.5px] font-bold text-bodytx">
            {tx("한 문장 써 보기", "Write a sentence", "写一句")} <ArrowRight size={13} aria-hidden />
          </Link>
        </div>
      </div>
    </div>
  );
}

/** 오늘의 문법 — 하루에 유형 하나. 가로로 긴 카드뉴스 4장(표지 → 틀린 문장·이유 → 바른 문장 → 개념)을 손으로 넘긴다. */
function GrammarDeck({ r }: { r: GrammarRule }) {
  const unit = CONCEPT_UNITS[r.unit];
  const [ok, ...rest] = r.fix.split(/\s*\(✗\s*/);
  const wrong = rest.join("").replace(/\)\s*$/, "");
  const frame = (n: number, body: ReactNode) => (
    <div className="relative flex h-full min-h-[230px] flex-col justify-center overflow-hidden rounded-xl3 border border-hairline bg-gradient-to-br from-jade-soft via-surface to-gold-soft px-6 pb-6 pt-12 md:min-h-[250px] md:px-10">
      <span className="absolute left-3 top-3 rounded-full bg-jade px-2 py-0.5 text-[11px] font-bold text-white shadow-sm">📐 {unit?.title ?? "문법"}</span>
      <span className="absolute right-3 top-3 rounded-full bg-black/45 px-2 py-0.5 text-[11px] font-bold tabular-nums text-white">{n}/4</span>
      {body}
    </div>
  );
  const slides = [
    frame(
      1,
      <>
        <p className="text-[12.5px] font-bold text-jade-dark">{r.level === "error" ? "한국인이 자주 틀려요" : "더 자연스럽게 써 봐요"}</p>
        <p className="mt-1 text-[24px] font-extrabold leading-snug text-ink md:text-[28px]">{r.title}</p>
        <p className="mt-3 text-[12.5px] text-muted">› 를 눌러 넘겨 보세요</p>
      </>,
    ),
    frame(
      2,
      <>
        <p className="text-[12.5px] font-bold text-seal">✗ 이렇게 쓰면 어색해요</p>
        {wrong ? (
          <p lang="zh" className="mt-1 font-cn text-[22px] text-seal line-through decoration-seal/50">{wrong}</p>
        ) : null}
        <p className="mt-2 max-w-[60ch] text-[14.5px] leading-relaxed text-ink">{r.why}</p>
      </>,
    ),
    frame(
      3,
      <>
        <p className="text-[12.5px] font-bold text-jade-dark">✓ 이렇게 고쳐요</p>
        <p lang="zh" className="mt-1 font-cn text-[20px] leading-relaxed text-ink md:text-[22px]">{ok}</p>
      </>,
    ),
    frame(
      4,
      <>
        <p className="text-[12.5px] font-bold text-jade-dark">📘 개념 정리 · {unit?.title ?? "문법"}</p>
        {unit ? (
          <div className="grammar-concept mt-1 max-w-[70ch] text-[13.5px] leading-relaxed text-ink [&_.fa-ex]:mt-2 [&_.fa-ex]:rounded-lg [&_.fa-ex]:bg-surface/80 [&_.fa-ex]:px-3 [&_.fa-ex]:py-1.5 [&_.k]:text-[12.5px] [&_.k]:text-bodytx [&_.z]:font-cn" dangerouslySetInnerHTML={{ __html: unit.html }} />
        ) : null}
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
          {unit?.modes?.[0] && (
            <Link href={`/hsk-practice?start=${unit.modes[0]}`} className="inline-flex items-center gap-1 text-[13px] font-bold text-jade-dark">
              이 유형 문제 풀기 <ArrowRight size={13} aria-hidden />
            </Link>
          )}
          <Link href="/grammar" className="inline-flex items-center gap-1 text-[13px] font-bold text-bodytx">
            문법 노트 <ArrowRight size={13} aria-hidden />
          </Link>
        </div>
      </>,
    ),
  ];
  return <AutoDeck label="오늘의 문법 카드뉴스" accent="var(--jade)" manual single slides={slides} />;
}

/** part="words": 사자성어·신조어 탭 카드 / part="grammar": 오늘의 문법 슬라이드 + 문법 노트 8편(홈에서 따로 놓는다) */
export default function StudyShowcase({ part = "words" }: { part?: "words" | "grammar" | "grammarNote" }) {
  const tx = txFor(useLocale());
  const { data } = useHskData("idiom", "trend", "grammar");
  const [last, setLast] = useState<number | null>(null);
  const [tab, setTabState] = useState<Tab>("idiom");
  const setTab = (t: Tab) => {
    setTabState(t);
    try {
      window.localStorage.setItem(TAB_KEY, t);
    } catch {}
  };
  useEffect(() => {
    try {
      const t = window.localStorage.getItem(TAB_KEY);
      if (t === "idiom" || t === "trend") setTabState(t);
      const v = window.localStorage.getItem(GRAMMAR_LAST_KEY);
      if (v != null) setLast(Number(v));
    } catch {
      /* 저장소 없음 */
    }
  }, []);

  const idioms = useMemo(() => todays(data?.idiom ?? [], 11, PER_DAY), [data]);
  const trends = useMemo(() => todays((data?.trend ?? []).filter((t) => t.k && t.h.length <= 8 && /[一-鿿]/.test(t.h)), 29, PER_DAY), [data]);
  const articles = data?.grammar.articles ?? [];
  const hooks = useMemo(() => todays(XHS_HOOKS, 5, PER_DAY), []);
  const rule = useMemo(() => todays(GRAMMAR_RULES.filter((r) => r.id !== "punct"), 47, 1)[0], []);
  // 카드를 누르면 뜨는 설명·연습 창 — 오답 보기는 같은 종류 전체에서 뽑는다
  const [sheet, setSheet] = useState<SheetWord | null>(null);
  const idiomPool = useMemo<SheetWord[]>(() => (data?.idiom ?? []).map((item) => ({ kind: "idiom", item })), [data]);
  const trendPool = useMemo<SheetWord[]>(() => (data?.trend ?? []).filter((t) => t.k && /[\u4e00-\u9fff]/.test(t.h)).map((item) => ({ kind: "trend", item })), [data]);

  const head = (icon: ReactNode, title: string, href: string, more: string, color: string) => (
    <div className="mb-2 flex items-center justify-between gap-2">
      <h3 className="flex items-center gap-1.5 text-[13.5px] font-extrabold" style={{ color }}>
        {icon} {title}
      </h3>
      <Link href={href} className="inline-flex items-center gap-0.5 text-[12px] font-bold text-bodytx hover:text-ink">
        {more} <ArrowRight size={12} aria-hidden />
      </Link>
    </div>
  );
  const skeleton = <div className="aspect-[5/4] w-full animate-pulse rounded-xl3 bg-surface-2" aria-hidden />;

  return (
    <section aria-labelledby={part === "words" ? "core-study-title" : undefined} aria-label={part === "grammar" ? tx("오늘의 문법", "Grammar of the day", "今日语法") : part === "grammarNote" ? tx("문법 노트", "Grammar notes", "语法笔记") : undefined} className={part === "grammarNote" ? "h-full" : "space-y-3"}>
      {part === "words" && (
        <>
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="core-study-title" className="text-[15px] font-extrabold text-ink">
          {tx("핵심 학습", "Core study", "核心学习")}
        </h2>
        <p className="text-[12px] text-muted">{tx("오늘의 카드뉴스 · 매일 바뀌어요", "Today's cards · new every day", "今日卡片 · 每天更新")}</p>
      </div>

      <div role="tablist" aria-label={tx("핵심 학습 종류", "Study type", "学习类型")} className="flex gap-1 rounded-full border border-hairline bg-surface p-1">
        {(
          [
            ["idiom", tx("사자성어", "Idioms", "成语"), "#3f6fc0"],
            ["trend", tx("신조어", "Buzzwords", "新词"), "#d4502f"],
          ] as const
        ).map(([k, label, c]) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={`flex-1 rounded-full py-1.5 text-[13px] font-bold transition-colors ${tab === k ? "text-white shadow-sm" : "text-bodytx hover:text-ink"}`}
            style={tab === k ? { background: c } : undefined}
          >
            {label}
          </button>
        ))}
      </div>
        </>
      )}

      {part === "words" && tab === "idiom" && (
        <div role="tabpanel">
          {head(<Library size={15} aria-hidden />, tx("오늘의 사자성어", "Idioms of the day", "今日成语"), "/idioms", tx("100선 전체", "All 100", "全部 100 条"), "#3f6fc0")}
          {idioms.length ? (
            <AutoDeck key="idiom" label={tx("오늘의 사자성어 카드뉴스", "Idiom cards", "今日成语卡片")} accent="#3f6fc0" pause={!!sheet} slides={idioms.map((it, i) => <IdiomSlide key={it.h} it={it} i={i} n={idioms.length} tx={tx} onOpen={() => setSheet({ kind: "idiom", item: it })} />)} />
          ) : (
            skeleton
          )}
        </div>
      )}
      {part === "words" && tab === "trend" && (
        <div role="tabpanel">
          {head(<Flame size={15} aria-hidden />, tx("오늘의 신조어", "Buzzwords of the day", "今日新词"), "/trends", tx(`${data ? data.trend.length : ""}개 전체`, "Browse all", "全部新词"), "#d4502f")}
          {trends.length ? (
            <AutoDeck key="trend" label={tx("오늘의 신조어 카드뉴스", "Buzzword cards", "今日新词卡片")} accent="#d4502f" pause={!!sheet} slides={trends.map((t, i) => <TrendSlide key={t.h} t={t} i={i} n={trends.length} hook={hooks[i] ?? ""} tx={tx} onOpen={() => setSheet({ kind: "trend", item: t })} />)} />
          ) : (
            skeleton
          )}
        </div>
      )}
      {part === "grammar" && (
        <div className="space-y-3">
          {head(<BookOpenText size={15} aria-hidden />, tx("오늘의 문법", "Grammar of the day", "今日语法"), "/grammar", tx("문법 노트", "Grammar notes", "语法笔记"), "var(--jade)")}
          {rule && <GrammarDeck r={rule} />}

        </div>
      )}
      {/* 문법 노트 — 8편 목록 + 이어 읽기 (홈에서 오늘의 문법 오른쪽 칸) */}
      {part === "grammarNote" && (
        <div className="hsk-card flex h-full flex-col p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-1.5 text-[13.5px] font-extrabold text-jade-dark">
              <BookOpenText size={15} aria-hidden /> {tx("문법 노트 · 문장성분 8편", "Grammar notes · 8 lessons", "语法笔记 · 8 篇")}
            </h3>
            <Link href={last != null ? `/grammar#g${last}` : "/grammar"} className="inline-flex items-center gap-1 rounded-full bg-jade px-3 py-1 text-[12.5px] font-bold text-white">
              {last != null ? tx(`${last + 1}편 이어 읽기`, "Continue", "继续阅读") : tx("처음부터 읽기", "Start reading", "开始阅读")} <ArrowRight size={13} aria-hidden />
            </Link>
          </div>
          {articles.length ? (
            <ol className="mt-3 grid flex-1 grid-cols-2 content-start gap-1.5">
              {articles.slice(0, 8).map((a, i) => (
                <li key={a.title}>
                  <Link
                    href={`/grammar#g${i}`}
                    className={`flex h-full items-center gap-2 rounded-xl2 border px-2.5 py-2 text-[12.5px] transition-colors hover:border-jade ${last === i ? "border-jade bg-jade-soft font-bold text-ink" : "border-hairline bg-surface text-bodytx"}`}
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-jade/15 text-[11px] font-bold tabular-nums text-jade-dark">{i + 1}</span>
                    <span className="min-w-0 truncate">{a.title.split(" — ")[0]}</span>
                  </Link>
                </li>
              ))}
            </ol>
          ) : (
            <div className="mt-3 h-20 animate-pulse rounded-xl2 bg-ivory" aria-hidden />
          )}
        </div>
      )}
      {sheet && <WordSheet word={sheet} pool={sheet.kind === "idiom" ? idiomPool : trendPool} onClose={() => setSheet(null)} />}
    </section>
  );
}
