// 신조어 상황 그림 — 분야 색 배경 위에 이모지 3개로 장면을 만든다(주인공 크게, 보조 둘은 둥실).
import { TREND_SCENES } from "./trend-scenes";

export default function TrendArt({ h, c1 = "#ec6440", c2 = "#ffab8c", className }: { h: string; c1?: string; c2?: string; className?: string }) {
  const [a, b, c] = TREND_SCENES[h] ?? ["✨", "💬", "🔥"];
  const gid = `ta-${[...h].map((ch) => ch.codePointAt(0)).join("").slice(0, 12)}`;
  return (
    <svg viewBox="0 0 200 120" className={className} role="img" aria-label={`${h} 상황 그림`}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={c2} stopOpacity={0.35} />
          <stop offset="1" stopColor={c1} stopOpacity={0.22} />
        </linearGradient>
      </defs>
      <rect width="200" height="120" fill="#fffaf5" />
      <rect width="200" height="120" fill={`url(#${gid})`} />
      {/* 배경 무늬 */}
      <g fill={c1} opacity={0.18}>
        <circle cx={22} cy={22} r={4} />
        <circle cx={178} cy={98} r={5} />
        <circle cx={160} cy={18} r={3} />
        <circle cx={34} cy={100} r={3} />
      </g>
      <g stroke={c1} strokeWidth={2} strokeLinecap="round" opacity={0.3} fill="none">
        <path d="M150 54 q6 -6 12 0 t12 0" />
        <path d="M20 62 q6 -6 12 0" />
      </g>
      <circle cx={100} cy={64} r={40} fill="#ffffff" opacity={0.8} />
      <circle cx={100} cy={64} r={40} fill="none" stroke={c1} strokeOpacity={0.25} strokeWidth={2} strokeDasharray="4 6" />
      <text x={100} y={82} textAnchor="middle" fontSize={50}>{a}</text>
      <text x={44} y={46} textAnchor="middle" fontSize={26} className="cn-float">{b}</text>
      <text x={158} y={92} textAnchor="middle" fontSize={26} className="cn-float-2">{c}</text>
    </svg>
  );
}
