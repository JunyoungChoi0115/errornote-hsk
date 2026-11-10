"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Search, Volume2, X } from "lucide-react";
import { Link } from "@/i18n/routing";
import { checkWriting, promptFor, recentDates, saveRecord } from "@/lib/hsk-practice/daily-writing";
import { checkGrammar } from "@/lib/hsk-practice/grammar-check";
import { CONCEPT_UNITS } from "@/lib/hsk-practice/concepts";
import { speak, ttsSupported } from "@/lib/hsk-practice/tts";
import { useDailyWriting } from "./use-daily-writing";
import WritingDictionary from "./WritingDictionary";

// 오늘의 작문 (무료) — 주제·문형·힌트 단어를 보고 2~3문장을 쓴 뒤,
// 자동 점검(문형·길이·문장 수·힌트 단어) + 모범 답안 + 자주 틀리는 점으로 스스로 비교한다.

const fmtDate = (d: string) => {
  const [, m, day] = d.split("-").map(Number);
  return `${m}/${day}`;
};

export default function DailyWriting({ date: dateParam }: { date: string | null }) {
  const { today, records } = useDailyWriting();
  const dates = today ? recentDates(7, today) : [];
  const date = today ? (dateParam && dates.includes(dateParam) ? dateParam : today) : null;
  const [text, setText] = useState("");
  const [checked, setChecked] = useState(false);
  const [dictOpen, setDictOpen] = useState(false);
  const area = useRef<HTMLTextAreaElement | null>(null);

  // 사전에서 고른 단어를 커서 자리에 넣는다
  const insert = (h: string) => {
    const el = area.current;
    const start = el?.selectionStart ?? text.length;
    const end = el?.selectionEnd ?? text.length;
    const next = text.slice(0, start) + h + text.slice(end);
    setText(next);
    setChecked(false);
    requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      el.setSelectionRange(start + h.length, start + h.length);
    });
  };

  // 날짜가 정해지거나 바뀌면 저장된 글을 불러온다
  useEffect(() => {
    if (!date) return;
    const rec = records[date];
    setText(rec?.text ?? "");
    setChecked(Boolean(rec?.done));
    // records 변화(저장 이벤트)로 입력 중인 글을 덮어쓰지 않도록 날짜 기준으로만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  if (!date) return <p className="py-10 text-center text-[13px] text-muted">불러오는 중…</p>;

  const p = promptFor(date);
  const grammar = checkGrammar(text);
  const gErrors = grammar.filter((g) => g.rule.level === "error").length;
  const checks = [
    ...checkWriting(p, text),
    {
      label: "문법 규칙",
      ok: gErrors === 0,
      detail: gErrors === 0 ? (grammar.length ? `확실한 오류는 없고 다듬을 점 ${grammar.length}개` : "규칙에 걸리는 오류가 없어요") : `틀린 곳 ${gErrors}개 의심 — 아래 문법 점검 확인`,
    },
  ];
  const isToday = date === today;

  const submit = () => {
    if (!text.trim()) return;
    saveRecord(date, { text: text.trim(), done: true, at: Date.now() });
    setChecked(true);
  };

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-5">
    <div className="mx-auto w-full max-w-[640px] space-y-4">
      <Link href="/learn" className="inline-block rounded-lg border border-line2 bg-raise px-2.5 py-1 text-[12px] font-semibold text-bodytx hover:text-ink">
        ← 홈으로
      </Link>

      <header>
        <p className="hsk-eyebrow">
          {isToday ? "今日 · 오늘의 작문" : `지난 작문 · ${fmtDate(date)}`}
        </p>
        <h1 className="mt-1 font-serif text-2xl text-ink">{p.topic}</h1>
        <p className="mt-1 text-[13.5px] text-bodytx">{p.task}</p>
      </header>

      <section className="hsk-card accent p-4">
        <p className="hsk-eyebrow">꼭 넣을 문형</p>
        <p className="mt-1">
          <b lang="zh" className="font-cn text-[18px] text-seal">
            {p.pattern.zh}
          </b>
          <span className="ml-2 text-[13px] text-bodytx">{p.pattern.ko}</span>
        </p>
        <p className="mt-2 rounded-lg bg-surface-2 px-3 py-2 text-[13px]">
          <span lang="zh" className="font-cn-sans text-ink">
            예) {p.pattern.ex}
          </span>
          <span className="ml-1.5 text-muted">{p.pattern.exK}</span>
        </p>
        <p className="mt-3 text-[11.5px] font-semibold text-muted">힌트 단어</p>
        <ul className="mt-1 flex flex-wrap gap-1.5">
          {p.words.map((w) => (
            <li key={w.h} className="rounded-lg border border-hairline bg-raise px-2.5 py-1 text-[13px]">
              <b lang="zh" className="font-cn text-ink">
                {w.h}
              </b>
              <span className="ml-1 text-bodytx">{w.p}</span>
              <span className="ml-1 text-muted">{w.k}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-2">
        <label htmlFor="dw-text" className="hsk-eyebrow block">
          내 작문 (2~3문장)
        </label>
        <textarea
          id="dw-text"
          ref={area}
          lang="zh"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setChecked(false);
          }}
          rows={5}
          placeholder="여기에 중국어로 써 보세요. 문장 끝에는 。를 찍어요."
          className="w-full rounded-xl2 border border-line2 bg-surface p-3 font-cn-sans text-[15px] leading-relaxed text-ink focus:border-focus focus:outline-none"
        />
        <button type="button" onClick={submit} disabled={!text.trim()} className="hsk-btn w-full disabled:opacity-50">
          {checked ? "다시 점검하기" : "다 썼어요 · 점검하고 모범 답안 보기"}
        </button>
      </section>

      {checked && (
        <>
          <section className="hsk-card p-4" aria-live="polite">
            <p className="hsk-eyebrow">자동 점검</p>
            <ul className="mt-2 space-y-1.5">
              {checks.map((c) => (
                <li key={c.label} className="flex items-start gap-2 text-[13.5px]">
                  {c.ok ? <Check size={16} className="mt-0.5 shrink-0 text-jade" aria-hidden /> : <X size={16} className="mt-0.5 shrink-0 text-seal" aria-hidden />}
                  <span>
                    <b className="text-ink">{c.label}</b> <span className="text-bodytx">— {c.detail}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section className="hsk-card p-4">
            <p className="hsk-eyebrow">문법 점검</p>
            {grammar.length === 0 ? (
              <p className="mt-2 text-[13.5px] text-bodytx">✅ 자주 틀리는 문법 규칙에 걸린 곳이 없어요. 모범 답안과 비교해 표현을 더 다듬어 보세요.</p>
            ) : (
              <ul className="mt-2 space-y-2.5">
                {grammar.map((g, i) => {
                  const unit = CONCEPT_UNITS[g.rule.unit];
                  return (
                    <li key={`${g.rule.id}-${i}`} className={`rounded-lg border p-3 ${g.rule.level === "error" ? "border-seal/50 bg-seal-soft/40" : "border-hairline bg-surface-2"}`}>
                      <p className="flex flex-wrap items-center gap-1.5 text-[13.5px]">
                        <span className={`rounded px-1.5 py-0.5 text-[11px] font-bold ${g.rule.level === "error" ? "bg-seal text-white" : "bg-gold/20 text-ink"}`}>
                          {g.rule.level === "error" ? "고쳐요" : "다듬기"}
                        </span>
                        <b className="text-ink">{g.rule.title}</b>
                      </p>
                      <p className="mt-1.5 text-[13px]">
                        <span className="text-muted">내 글: </span>
                        <mark lang="zh" className="rounded bg-gold/25 px-1 font-cn-sans text-[14px] text-ink">
                          {g.text}
                        </mark>
                      </p>
                      <p className="mt-1 text-[13px] leading-relaxed text-bodytx">{g.rule.why}</p>
                      <p lang="zh" className="mt-1 text-[13px] leading-relaxed text-ink">
                        👉 {g.rule.fix}
                      </p>
                      {unit && (
                        <details className="mt-1.5">
                          <summary className="cursor-pointer text-[12px] font-semibold text-seal">개념 다시 보기 · {unit.title}</summary>
                          <div className="hsk-article mt-1.5 text-[13px] leading-[1.75] text-bodytx" dangerouslySetInnerHTML={{ __html: unit.html }} />
                        </details>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="mt-2 text-[11.5px] text-muted">
              HSK 문법 노트·개념 단원에서 정리한 규칙(어순·보어·把/被자문·비교문·이합동사 등
              30여 개)으로 점검해요. 규칙 밖의 오류는 못 잡을 수 있으니 모범 답안과도 비교해 보세요.
            </p>
          </section>

          <section className="hsk-card p-4">
            <div className="flex items-center justify-between">
              <p className="hsk-eyebrow">모범 답안</p>
              {ttsSupported() && (
                <button type="button" onClick={() => speak(p.model.zh)} className="hsk-chip inline-flex items-center gap-1">
                  <Volume2 size={14} aria-hidden /> 듣기
                </button>
              )}
            </div>
            <p lang="zh" className="mt-2 font-cn-sans text-[16px] leading-relaxed text-ink">
              {p.model.zh}
            </p>
            <p className="mt-1 text-[13px] text-bodytx">{p.model.p}</p>
            <p className="mt-1 text-[13px] text-muted">{p.model.k}</p>
            <p className="mt-3 rounded-lg bg-surface-2 p-2.5 text-[13px] leading-relaxed text-bodytx">⚠️ 자주 틀리는 점 — {p.tip}</p>
            <p className="mt-2 text-[11.5px] text-muted">모르는 단어는 드래그하면 뜻을 보고 단어장에 담을 수 있어요.</p>
          </section>
        </>
      )}

      {dates.length > 0 && (
        <section className="space-y-2">
          <p className="hsk-eyebrow">최근 7일</p>
          <ul className="grid gap-1.5">
            {dates.map((d) => {
              const done = records[d]?.done;
              return (
                <li key={d}>
                  <Link
                    href={d === today ? "/daily-writing" : `/daily-writing?d=${d}`}
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-[13px] ${d === date ? "border-seal bg-surface-2" : "border-hairline bg-raise hover:border-seal"}`}
                  >
                    <span className="w-10 font-semibold text-muted">{d === today ? "오늘" : fmtDate(d)}</span>
                    <span className="min-w-0 flex-1 truncate text-ink">{promptFor(d).topic}</span>
                    <span className={done ? "font-semibold text-jade" : "text-muted"}>{done ? "✓ 완료" : "안 씀"}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <p className="text-[11.5px] text-muted">작문 기록은 이 기기의 브라우저에 저장돼요.</p>
        </section>
      )}
    </div>

      {/* 데스크톱: 작문 칸 오른쪽에 따라다니는 사전 */}
      <div className="hidden lg:sticky lg:top-20 lg:block">
        <WritingDictionary onInsert={insert} />
      </div>

      {/* 모바일: 오른쪽 아래 떠 있는 사전 버튼 → 오른쪽에서 열리는 사전 */}
      {!dictOpen && (
        <button
          type="button"
          onClick={() => setDictOpen(true)}
          className="fixed bottom-24 right-4 z-40 inline-flex items-center gap-1 rounded-full bg-seal px-4 py-2.5 text-[13.5px] font-bold text-white shadow-hsk lg:hidden"
        >
          <Search size={15} aria-hidden /> 사전
        </button>
      )}
      {dictOpen && (
        <div className="fixed bottom-24 right-3 top-20 z-50 w-[min(340px,calc(100vw-24px))] lg:hidden">
          <WritingDictionary onInsert={insert} onClose={() => setDictOpen(false)} className="h-full" />
        </div>
      )}
    </div>
  );
}
