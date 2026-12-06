"use client";

import type { ReactNode } from "react";
import { Volume2 } from "lucide-react";
import { speak } from "@/lib/hsk-practice/tts";
import { useTx } from "@/lib/ui-i18n";

// HSK 연습 화면 공용 조각 — HSK 대비 사이트의 .eyebrow / .title / .speak / .seg / .stat 모양.

export function PageHead({ eyebrow, title, sub }: { eyebrow: string; title: string; sub?: ReactNode }) {
  return (
    <header className="mb-4">
      <p className="hsk-eyebrow">{eyebrow}</p>
      <h1 className="mt-1 text-[24px] text-ink">{title}</h1>
      {sub && <p className="mt-1 text-[13.5px] leading-relaxed text-bodytx">{sub}</p>}
    </header>
  );
}

export function SpeakButton({
  text,
  label,
  small = false,
  className = "",
}: {
  text: string;
  label?: string;
  small?: boolean;
  className?: string;
}) {
  const tx = useTx();
  label ??= tx("발음", "Listen", "发音");
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        speak(text);
      }}
      className={`inline-flex items-center gap-1 rounded-full border border-line2 bg-raise font-semibold text-bodytx transition-colors hover:border-muted hover:text-ink ${
        small ? "px-2.5 py-1 text-[12px]" : "px-3.5 py-1.5 text-[13px]"
      } ${className}`}
    >
      <Volume2 size={small ? 13 : 15} aria-hidden />
      {label}
    </button>
  );
}

export function Seg<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string; disabled?: boolean }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex max-w-full overflow-x-auto rounded-xl border border-line2 bg-surface-2 p-1 [scrollbar-width:none]">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          disabled={o.disabled}
          onClick={() => onChange(o.value)}
          className={`flex-1 shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[13px] font-semibold transition-colors disabled:opacity-40 ${
            o.value === value ? "bg-surface text-ink shadow-sm" : "text-bodytx hover:text-ink"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Stat({
  n,
  label,
  tone,
}: {
  n: ReactNode;
  label: string;
  tone?: "seal" | "jade" | "gold";
}) {
  const color = tone === "seal" ? "text-seal" : tone === "jade" ? "text-jade" : tone === "gold" ? "text-gold" : "text-ink";
  return (
    <div className="rounded-xl2 border border-hairline bg-surface px-3.5 py-3">
      <div className={`font-serif text-[26px] font-semibold leading-none ${color}`}>{n}</div>
      <div className="mt-1 text-[11.5px] font-semibold tracking-wide text-muted">{label}</div>
    </div>
  );
}

export function LoadState({ error }: { error?: string | null }) {
  const tx = useTx();
  if (error) {
    return (
      <div role="alert" className="rounded-xl2 border border-seal-soft bg-seal-soft/50 p-4 text-sm text-ink">
        {error}
      </div>
    );
  }
  return (
    <div className="space-y-3" aria-busy="true" aria-label={tx("불러오는 중", "Loading", "加载中")}>
      <div className="h-24 animate-pulse rounded-xl3 border border-hairline bg-surface" />
      <div className="h-40 animate-pulse rounded-xl3 border border-hairline bg-surface" />
    </div>
  );
}

/** 정적 데이터 HTML(문제 본문·노트) 렌더 — 데이터 파일 작성자가 넣은 마크업만 들어온다 */
export function Rich({ html, className = "" }: { html: string; className?: string }) {
  return <div className={`hsk-rich ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
}

export function Notice({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-hairline bg-surface-2 px-3 py-2 text-[12.5px] text-bodytx">{children}</p>;
}
