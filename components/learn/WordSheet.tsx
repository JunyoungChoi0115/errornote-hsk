"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, BookmarkPlus, Check, RotateCcw, Volume2, X } from "lucide-react";
import { Link } from "@/i18n/routing";
import { catOf, DRAMA_THEME, IDIOM_LABEL, IDIOM_THEME, TCAT_LABEL, TTHEME } from "@/lib/hsk-practice/constants";
import { highlightTerm, shuffle } from "@/lib/hsk-practice/quiz";
import { isRight } from "@/lib/hsk-practice/answer";
import { speak, ttsSupported } from "@/lib/hsk-practice/tts";
import { useWordbook } from "@/lib/hsk-practice/use-progress";
import type { IdiomItem, TrendItem } from "@/lib/hsk-practice/types";
import { Rich, SpeakButton } from "@/components/hsk-practice/ui";
import IdiomArt from "./art/IdiomArt";
import TrendArt from "./art/TrendArt";

// 홈 카드뉴스에서 단어를 누르면 뜨는 창 — [설명] 카드 그대로 + [연습] 그 단어로 4문제(뜻·빈칸·듣기·쓰기).

export type SheetWord = { kind: "idiom"; item: IdiomItem } | { kind: "trend"; item: TrendItem };

const plain = (html?: string) => (html ?? "").replace(/<[^>]+>/g, "");

function themeOf(w: SheetWord) {
  if (w.kind === "idiom") return IDIOM_THEME[w.item.cat] ?? { c1: "#3f6fc0", c2: "#9db8ea", e: "📚" };
  const c = catOf(w.item);
  const bt = c === "drama" && w.item.badge ? DRAMA_THEME[w.item.badge] : undefined;
  return bt ?? TTHEME[c] ?? { c1: "#ec6440", c2: "#ffab8c", e: "🔥" };
}
const meaningOf = (w: SheetWord) => (w.kind === "idiom" ? w.item.note : plain(w.item.k));
function exampleOf(w: SheetWord): { z: string; p?: string; k?: string } | undefined {
  if (w.kind === "idiom") return w.item.ex?.find((x) => x.z.includes(w.item.h)) ?? w.item.ex?.[0];
  const t = w.item;
  if (t.ex?.z.includes(t.h)) return t.ex;
  return t.d?.find((l) => l.z.includes(t.h)) ?? t.ex;
}

/* ───────── 설명 ───────── */
function Detail({ w }: { w: SheetWord }) {
  const th = themeOf(w);
  const t = w.item;
  return (
    <div className="overflow-hidden rounded-xl3 border border-hairline bg-surface">
      {w.kind === "idiom" ? (
        <IdiomArt h={t.h} className="block aspect-[5/3] w-full" />
      ) : (
        <TrendArt h={t.h} c1={th.c1} c2={th.c2} e={th.e} className="block aspect-[5/3] w-full" />
      )}
      <div className="p-5 text-white" style={{ background: `linear-gradient(150deg, ${th.c1}, ${th.c2})` }}>
        <span className="rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-semibold">
          {w.kind === "idiom" ? IDIOM_LABEL[w.item.cat] : TCAT_LABEL[catOf(w.item)] ?? "신조어"}
        </span>
        <div lang="zh" className={`mt-3 font-cn font-bold leading-tight ${t.h.length > 6 ? "text-[28px]" : "text-[40px]"}`}>
          {t.h}
        </div>
        <div className="font-serif text-[15px] italic opacity-90">{t.p}</div>
        <SpeakButton text={t.h} small className="mt-3 !border-white/40 !bg-white/15 !text-white" />
      </div>
      <div className="space-y-3 p-5">
        {w.kind === "idiom" ? (
          <>
            <div>
              <p className="text-[11px] font-bold text-muted">사전적 의미</p>
              <p className="text-[14px] text-ink">{w.item.k}</p>
            </div>
            <div className="rounded-xl bg-seal-soft p-3">
              <p className="text-[11px] font-bold text-seal">2030 실생활 뉘앙스</p>
              <p className="text-[14px] text-ink">{w.item.note}</p>
            </div>
            {w.item.ex?.map((x) => (
              <div key={x.z} className="border-l-2 border-line2 pl-3">
                <Rich html={highlightTerm(x.z, t.h)} className="font-cn-sans text-[15px] text-ink" />
                <p className="font-serif text-[12.5px] italic text-bodytx">{x.p}</p>
                <p className="text-[12.5px] text-bodytx">{x.k}</p>
              </div>
            ))}
          </>
        ) : (
          <>
            <p className="text-[14px] text-ink">
              <b lang="zh" className="font-cn-sans">
                {t.h}
              </b>{" "}
              = {plain(w.item.k)}
            </p>
            {w.item.note && <Rich html={w.item.note} className="text-[13.5px] leading-[1.8] text-bodytx" />}
            {(w.item.d?.length ? w.item.d : w.item.ex ? [{ a: "A", ...w.item.ex }] : []).map((l, i) => (
              <div key={i} className="border-l-2 border-line2 pl-3">
                <Rich html={highlightTerm(l.z, t.h)} className="font-cn-sans text-[15px] text-ink" />
                <p className="font-serif text-[12.5px] italic text-bodytx">{l.p}</p>
                <p className="text-[12.5px] text-bodytx">{l.k}</p>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}

/* ───────── 연습 ───────── */
type Step =
  | { kind: "meaning"; q: string; o: string[]; a: number }
  | { kind: "blank"; q: string; o: string[]; a: number; hint?: string }
  | { kind: "listen"; q: string; o: string[]; a: number }
  | { kind: "write"; q: string; answer: string };

function buildSteps(w: SheetWord, pool: SheetWord[]): Step[] {
  const h = w.item.h;
  const others = shuffle(pool.filter((x) => x.item.h !== h));
  const sameLen = others.filter((x) => Math.abs(x.item.h.length - h.length) <= 1);
  const pickWords = (n: number) => [...sameLen, ...others].map((x) => x.item.h).filter((v, i, a) => a.indexOf(v) === i).slice(0, n);
  const mc = (right: string, wrong: string[]) => {
    const o = shuffle([right, ...wrong.slice(0, 3)]);
    return { o, a: o.indexOf(right) };
  };
  const steps: Step[] = [];
  const mean = meaningOf(w);
  steps.push({
    kind: "meaning",
    q: `<b lang="zh" class="font-cn-sans text-[20px]">${h}</b> 의 뜻으로 알맞은 것은?`,
    ...mc(
      mean,
      others.map((x) => meaningOf(x)).filter((m) => m && m !== mean),
    ),
  });
  const ex = exampleOf(w);
  if (ex && ex.z.includes(h)) {
    steps.push({
      kind: "blank",
      q: `빈칸에 들어갈 말을 고르세요.<br><span lang="zh" class="font-cn-sans text-[17px]">${ex.z.split(h).join('<span class="blank">____</span>')}</span>`,
      hint: ex.k,
      ...mc(h, pickWords(3)),
    });
  }
  if (ttsSupported()) steps.push({ kind: "listen", q: "🔊 들리는 표현을 고르세요.", ...mc(h, pickWords(3)) });
  if (h.length <= 6 && /[一-鿿]/.test(h)) {
    steps.push({ kind: "write", q: `뜻과 병음을 보고 중국어로 써 보세요.<br><b>${mean}</b><br><span class="font-serif italic">${w.item.p}</span>`, answer: h });
  }
  return steps;
}

function Practice({ w, pool, onDone }: { w: SheetWord; pool: SheetWord[]; onDone?: (score: number, total: number) => void }) {
  const [seed, setSeed] = useState(0);
  const steps = useMemo(() => buildSteps(w, pool), [w, pool, seed]); // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const [typed, setTyped] = useState("");
  const [res, setRes] = useState<boolean | null>(null);
  const [score, setScore] = useState(0);
  const step = steps[i];

  useEffect(() => {
    if (step?.kind === "listen") {
      const t = setTimeout(() => speak(w.item.h), 300);
      return () => clearTimeout(t);
    }
  }, [step, w]);

  const restart = () => {
    setSeed((s) => s + 1);
    setI(0);
    setPick(null);
    setTyped("");
    setRes(null);
    setScore(0);
  };
  const judge = (ok: boolean) => {
    setRes(ok);
    if (ok) setScore((s) => s + 1);
  };
  const next = () => {
    if (i + 1 >= steps.length) onDone?.(score, steps.length);
    setI(i + 1);
    setPick(null);
    setTyped("");
    setRes(null);
  };

  if (!step) {
    return (
      <div className="rounded-xl3 border border-hairline bg-surface p-5 text-center">
        <p className="text-[40px]" aria-hidden>
          {score === steps.length ? "🎉" : score >= steps.length / 2 ? "👍" : "💪"}
        </p>
        <p className="mt-1 text-[18px] font-extrabold text-ink">
          {steps.length}문제 중 {score}문제 맞혔어요
        </p>
        <p className="mt-1 text-[13px] text-bodytx">{score === steps.length ? "이제 이 표현은 내 것! 문장에 직접 써 보면 오래 기억돼요." : "틀린 부분은 [설명]을 한 번 더 보고 다시 풀어 보세요."}</p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button type="button" onClick={restart} className="hsk-btn ghost inline-flex items-center justify-center gap-1">
            <RotateCcw size={14} aria-hidden /> 다시 풀기
          </button>
          {w.kind === "trend" ? (
            <Link href={`/hotword-practice?h=${encodeURIComponent(w.item.h)}`} className="hsk-btn inline-flex items-center justify-center gap-1">
              문장 써 보기 <ArrowRight size={14} aria-hidden />
            </Link>
          ) : (
            <Link href="/daily-writing" className="hsk-btn inline-flex items-center justify-center gap-1">
              작문에 써 보기 <ArrowRight size={14} aria-hidden />
            </Link>
          )}
        </div>
      </div>
    );
  }

  const answered = res !== null;
  return (
    <div className="rounded-xl3 border border-hairline bg-surface p-4">
      <div className="mb-2 flex items-center justify-between text-[12px] font-semibold text-muted">
        <span>
          {{ meaning: "뜻 고르기", blank: "빈칸 채우기", listen: "듣고 고르기", write: "직접 쓰기" }[step.kind]}
        </span>
        <span className="tabular-nums">
          {i + 1} / {steps.length}
        </span>
      </div>
      <div className="hsk-progress mb-3">
        <i style={{ width: `${(i / steps.length) * 100}%` }} />
      </div>
      <Rich html={step.q} className="mb-3 text-[15px] leading-relaxed text-ink" />
      {step.kind === "listen" && (
        <button type="button" onClick={() => speak(w.item.h)} className="hsk-chip mb-3 inline-flex items-center gap-1">
          <Volume2 size={14} aria-hidden /> 다시 듣기
        </button>
      )}

      {step.kind === "write" ? (
        <div className="space-y-2">
          <input
            lang="zh"
            value={typed}
            disabled={answered}
            onChange={(e) => setTyped(e.target.value.slice(0, 30))}
            onKeyDown={(e) => e.key === "Enter" && typed.trim() && !answered && judge(isRight({ o: [step.answer], a: 0, ui: "type" }, typed))}
            placeholder="중국어로 쓰기"
            aria-label="중국어로 쓰기"
            className={`w-full rounded-xl2 border px-3 py-2.5 font-cn-sans text-[18px] text-ink ${res === true ? "border-jade bg-jade-soft" : res === false ? "border-seal bg-seal-soft" : "border-line2 bg-surface"}`}
          />
          {!answered && (
            <button type="button" disabled={!typed.trim()} onClick={() => judge(isRight({ o: [step.answer], a: 0, ui: "type" }, typed))} className="hsk-btn ghost w-full disabled:opacity-50">
              확인
            </button>
          )}
          {res === false && (
            <p className="text-[13px] text-ink">
              정답 <b lang="zh" className="font-cn-sans text-jade">{step.answer}</b>
            </p>
          )}
        </div>
      ) : (
        <div className={`grid gap-2 ${step.kind === "meaning" ? "" : "grid-cols-2"}`}>
          {step.o.map((op, k) => {
            const st = !answered ? "" : k === step.a ? "ok" : k === pick ? "no" : "";
            return (
              <button
                key={k}
                type="button"
                disabled={answered}
                onClick={() => {
                  setPick(k);
                  judge(k === step.a);
                }}
                className={`flex items-center gap-2 rounded-xl2 border p-3 text-left text-[14.5px] ${
                  st === "ok" ? "border-jade bg-jade-soft" : st === "no" ? "border-seal bg-seal-soft" : "border-hairline bg-raise hover:border-line2"
                }`}
              >
                {st === "ok" ? <Check size={15} className="shrink-0 text-jade" aria-hidden /> : st === "no" ? <X size={15} className="shrink-0 text-seal" aria-hidden /> : null}
                <span lang={step.kind === "meaning" ? undefined : "zh"} className={step.kind === "meaning" ? "" : "font-cn-sans text-[16px]"}>
                  {op}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {answered && (
        <div className="mt-3 space-y-2">
          <p className={`rounded-xl p-2.5 text-[13px] ${res ? "bg-jade-soft" : "bg-seal-soft"} text-ink`}>
            <b>{res ? "✔ 정답" : "✘ 오답"}</b>
            {step.kind === "blank" && step.hint ? ` · ${step.hint}` : ""}
            {step.kind !== "meaning" ? ` · ${w.item.h} = ${meaningOf(w)}` : ""}
          </p>
          <button type="button" onClick={next} className="hsk-btn w-full">
            {i + 1 >= steps.length ? "결과 보기" : "다음 문제"}
          </button>
        </div>
      )}
    </div>
  );
}

/* ───────── 창 ───────── */
export default function WordSheet({ word, pool, onClose }: { word: SheetWord; pool: SheetWord[]; onClose: () => void }) {
  const [tab, setTab] = useState<"detail" | "practice">("detail");
  const wordbook = useWordbook();
  const [saved, setSaved] = useState(false);
  const h = word.item.h;
  const inWb = saved || wordbook.has(h);

  useEffect(() => {
    setTab("detail");
    setSaved(false);
  }, [h]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/45 sm:items-center sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${h} 설명과 연습`}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[22px] bg-ivory shadow-hsk sm:rounded-[22px]"
      >
        <div className="flex items-center gap-2 border-b border-hairline px-3 py-2.5">
          <div className="flex rounded-full bg-surface-2 p-0.5" role="tablist">
            {(["detail", "practice"] as const).map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={`rounded-full px-3.5 py-1.5 text-[13px] font-bold ${tab === t ? "bg-surface text-ink shadow-sm" : "text-muted"}`}
              >
                {t === "detail" ? "📖 설명" : "✍️ 연습"}
              </button>
            ))}
          </div>
          <button
            type="button"
            disabled={inWb}
            onClick={async () => setSaved(await wordbook.add({ h, p: word.item.p, k: meaningOf(word) }))}
            className="ml-auto inline-flex items-center gap-1 rounded-full border border-line2 px-2.5 py-1 text-[12px] font-semibold text-bodytx disabled:opacity-60"
          >
            <BookmarkPlus size={13} aria-hidden /> {inWb ? "단어장에 있음" : "단어장 담기"}
          </button>
          <button type="button" onClick={onClose} aria-label="닫기" className="rounded-full p-1.5 text-muted hover:bg-surface-2 hover:text-ink">
            <X size={18} aria-hidden />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-3" style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom, 0px))" }}>
          {tab === "detail" ? (
            <div className="space-y-3">
              <Detail w={word} />
              <button type="button" onClick={() => setTab("practice")} className="hsk-btn w-full">
                ✍️ 이 표현 연습하기
              </button>
            </div>
          ) : (
            <Practice key={h} w={word} pool={pool} />
          )}
        </div>
      </div>
    </div>
  );
}
