import type { ReactNode } from "react";

/**
 * 오늘의 학습 hero — HSK 대비 사이트 스타일: 면 카드 + 상단 seal→jade 선, Spectral 제목.
 * 내부에 <LipButton> 등을 children 으로 넣는다.
 */
export default function HeroCard({
  title,
  subtitle,
  children,
  className = "",
}: {
  title: string;
  subtitle?: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`hsk-card accent card-pop p-5 text-ink ${className}`}
    >
      <div className="relative">
        <p className="hsk-eyebrow">今日 · 오늘의 학습</p>
        <h2 className="mt-1 font-serif text-[clamp(22px,5vw,28px)] font-semibold leading-tight">{title}</h2>
        {subtitle && <p className="mt-1.5 text-[13.5px] leading-relaxed text-bodytx">{subtitle}</p>}
        {children && <div className="mt-4">{children}</div>}
      </div>
    </div>
  );
}
