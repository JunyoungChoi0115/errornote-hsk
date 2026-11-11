// 사자성어 그림 — 장면 데이터(idiom-scenes)를 원형 조각(prims)으로 그린다. 서버·클라이언트 모두 사용 가능.
import { PRIMS } from "./prims";
import { IDIOM_SCENES, type Scene } from "./idiom-scenes";

const BG: Record<NonNullable<Scene["bg"]>, { sky: [string, string]; ground: string }> = {
  day: { sky: ["#cfe9fb", "#f3fbff"], ground: "#cfe8b8" },
  night: { sky: ["#27305a", "#5a5f97"], ground: "#4b5679" },
  room: { sky: ["#fbf1e1", "#fff8ee"], ground: "#e7d3b5" },
  sea: { sky: ["#bfe3fb", "#eef9ff"], ground: "#5aa9e6" },
  warm: { sky: ["#ffe1c2", "#fff4e6"], ground: "#ecd0a8" },
  gym: { sky: ["#e4eef3", "#f7fbfc"], ground: "#c9d4da" },
  shop: { sky: ["#ffe4ee", "#fff6f9"], ground: "#f2d2dc" },
  dark: { sky: ["#3a3a46", "#5b5b6a"], ground: "#3f3f4c" },
};
// 글자가 들어 있는 조각은 좌우 반전하지 않는다(flip 은 조각 안에서 꼬리 방향 등으로만 처리)
const NO_MIRROR = new Set(["bubble", "thought", "text", "mark", "tag", "paper", "calendar", "ticket", "stamp", "phone", "frame", "coin"]);
const DEFAULT_BG = { sky: ["#f4f1fb", "#fdfcff"] as [string, string], ground: "#e6e0f2" };

export function hasIdiomArt(h: string) {
  return !!IDIOM_SCENES[h];
}

export default function IdiomArt({ h, className, title }: { h: string; className?: string; title?: string }) {
  const scene = IDIOM_SCENES[h];
  if (!scene) return null;
  const bg = scene.bg ? BG[scene.bg] : DEFAULT_BG;
  const gid = `ia-${h.charCodeAt(0)}-${h.charCodeAt(1)}`;
  return (
    <svg viewBox="0 0 200 120" className={className} role="img" aria-label={title ?? `${h} 그림`}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={bg.sky[0]} />
          <stop offset="1" stopColor={bg.sky[1]} />
        </linearGradient>
      </defs>
      <rect width="200" height="120" fill={`url(#${gid})`} />
      <rect y="104" width="200" height="16" fill={bg.ground} />
      {scene.items.map(([k, x, y, o = {}], i) => {
        const P = PRIMS[k];
        if (!P) return null;
        const s = o.s ?? 1;
        const tf = `translate(${x} ${y})${o.r ? ` rotate(${o.r})` : ""} scale(${o.flip && !NO_MIRROR.has(k) ? -s : s} ${s})`;
        return (
          <g key={i} transform={tf}>
            {P(o)}
          </g>
        );
      })}
    </svg>
  );
}
