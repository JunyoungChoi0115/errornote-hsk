"use client";

import type { ReactNode } from "react";
import { Link } from "@/i18n/routing";

type Variant = "blue" | "jade" | "gold" | "white";

// HSK 대비 사이트의 .bigbtn 스타일 — 평평한 면 + 부드러운 색 그림자, hover 시 살짝 떠오름.
// (API·variant 이름은 기존 그대로 유지: blue = HSK seal 주 버튼, white = ghost 버튼)
const VARIANT: Record<Variant, string> = {
  blue: "bg-seal text-seal-ink border-transparent shadow-[0_8px_20px_-12px_color-mix(in_srgb,var(--seal)_70%,transparent)]",
  jade: "bg-jade text-raise border-transparent shadow-[0_8px_20px_-12px_color-mix(in_srgb,var(--jade)_70%,transparent)]",
  gold: "bg-gold text-raise border-transparent shadow-[0_8px_20px_-12px_color-mix(in_srgb,var(--gold)_70%,transparent)]",
  white: "bg-surface text-ink border-line2 hover:border-muted",
};

interface LipButtonProps {
  variant?: Variant;
  full?: boolean;
  href?: string;
  type?: "button" | "submit";
  onClick?: () => void;
  className?: string;
  children: ReactNode;
}

export default function LipButton({
  variant = "blue",
  full = false,
  href,
  type = "button",
  onClick,
  className = "",
  children,
}: LipButtonProps) {
  const cls = `lip inline-flex items-center justify-center gap-1.5 rounded-[13px] border px-5 py-3 text-[15px] font-semibold ${VARIANT[variant]} ${full ? "w-full" : ""} ${className}`;

  if (href) {
    return (
      <Link href={href} className={cls}>
        {children}
      </Link>
    );
  }
  return (
    <button type={type} onClick={onClick} className={cls}>
      {children}
    </button>
  );
}
