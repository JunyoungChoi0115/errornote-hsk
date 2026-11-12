// 성어 그림용 작은 그림 조각(원형). 모두 단순한 평면(flat) 스타일.
// 좌표: 땅에 서는 것은 (0,0)이 바닥 가운데, 떠 있는 것은 (0,0)이 가운데. 장면 viewBox 0 0 200 120.
import type { ReactNode } from "react";

export const C = {
  skin: "#f6c9a0",
  hair: "#2d2a32",
  ink: "#2d2a32",
  pants: "#3b4766",
  red: "#e0533d",
  gold: "#f2c230",
  green: "#3fa36b",
  leaf: "#6cc08b",
  brown: "#9a6b45",
  water: "#5aa9e6",
  sky: "#cfe6f7",
  grey: "#9aa3ad",
  white: "#ffffff",
  paper: "#fffdf6",
  pink: "#f08aa5",
  purple: "#8b6fd8",
  orange: "#f08a3c",
  blue: "#3f6fc0",
};

export type Opt = {
  s?: number;
  c?: string;
  c2?: string;
  flip?: boolean;
  r?: number;
  mood?: string;
  pose?: string;
  t?: string;
  o?: number;
  hair?: string;
  w?: number;
  h?: number;
  n?: number;
};

const sw = { strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

// ───── 사람 ─────
function Face({ mood = "happy" }: { mood?: string }) {
  const eye = (dx: number) => <circle key={dx} cx={dx} cy={-1} r={1.4} fill={C.ink} />;
  const eyes = [eye(-3.6), eye(3.6)];
  const closed = (
    <g stroke={C.ink} strokeWidth={1.2} fill="none" {...sw}>
      <path d="M-5.5 -1 q2 1.6 4 0" />
      <path d="M1.5 -1 q2 1.6 4 0" />
    </g>
  );
  const cheeks = (
    <g fill={C.pink} opacity={0.55}>
      <circle cx={-6} cy={2.6} r={1.8} />
      <circle cx={6} cy={2.6} r={1.8} />
    </g>
  );
  const m = (d: string, fill = "none") => <path d={d} stroke={C.ink} strokeWidth={1.2} fill={fill} {...sw} />;
  switch (mood) {
    case "sad":
      return (
        <g>
          {eyes}
          <g stroke={C.ink} strokeWidth={1} {...sw}>
            <path d="M-6 -4.5 l4 -1.5" />
            <path d="M6 -4.5 l-4 -1.5" />
          </g>
          {m("M-3 5.2 q3 -2.6 6 0")}
          <path d="M5 1 q1 2.4 0 3.4 q-1 -1 0 -3.4z" fill={C.water} />
        </g>
      );
    case "cry":
      return (
        <g>
          {closed}
          {m("M-3 5.4 q3 -2.4 6 0")}
          <path d="M-5 1 v6 M5 1 v6" stroke={C.water} strokeWidth={1.6} {...sw} />
        </g>
      );
    case "cryLaugh":
      return (
        <g>
          {closed}
          {m("M-3.5 3 q3.5 4 7 0z", C.ink)}
          <path d="M-6 1 q-1 3 0 4 M6 1 q1 3 0 4" stroke={C.water} strokeWidth={1.4} fill="none" {...sw} />
        </g>
      );
    case "tired":
      return (
        <g>
          <g stroke={C.ink} strokeWidth={1.2} {...sw}>
            <path d="M-5.5 -0.5 h4" />
            <path d="M1.5 -0.5 h4" />
          </g>
          {m("M-2.5 5 q1.2 -1 2.5 0 q1.2 1 2.5 0")}
          <path d="M-6 -3 q2 -1 3.5 0" stroke={C.grey} strokeWidth={0.8} fill="none" />
        </g>
      );
    case "shock":
      return (
        <g>
          <circle cx={-3.6} cy={-1} r={2.4} fill={C.white} stroke={C.ink} strokeWidth={0.9} />
          <circle cx={3.6} cy={-1} r={2.4} fill={C.white} stroke={C.ink} strokeWidth={0.9} />
          <circle cx={-3.6} cy={-1} r={0.9} fill={C.ink} />
          <circle cx={3.6} cy={-1} r={0.9} fill={C.ink} />
          <ellipse cx={0} cy={5} rx={1.8} ry={2.3} fill={C.ink} />
        </g>
      );
    case "angry":
      return (
        <g>
          {eyes}
          <g stroke={C.ink} strokeWidth={1.3} {...sw}>
            <path d="M-6 -5.5 l4 2" />
            <path d="M6 -5.5 l-4 2" />
          </g>
          {m("M-3 5.5 q3 -2.6 6 0")}
          <g fill={C.red} opacity={0.5}>
            <circle cx={-6} cy={2.6} r={2} />
            <circle cx={6} cy={2.6} r={2} />
          </g>
        </g>
      );
    case "calm":
      return (
        <g>
          {closed}
          {m("M-2 4 q2 1.6 4 0")}
        </g>
      );
    case "cool":
      return (
        <g>
          <path d="M-7.5 -3 h15 l-1 4 q-3 1.2 -5.5 -0.5 h-2 q-2.5 1.7 -5.5 0.5z" fill={C.ink} />
          {m("M-2 4.5 q2.5 1.4 5 -0.6")}
        </g>
      );
    case "love":
      return (
        <g>
          {[-3.6, 3.6].map((x) => (
            <path key={x} transform={`translate(${x} -1.5) scale(0.42)`} d="M0 3 C-6 -2 -4 -7 0 -4 C4 -7 6 -2 0 3z" fill={C.red} />
          ))}
          {m("M-3 3.5 q3 3 6 0")}
          {cheeks}
        </g>
      );
    case "smug":
      return (
        <g>
          <g stroke={C.ink} strokeWidth={1.2} {...sw}>
            <path d="M-5.5 -0.5 h4" />
            <path d="M1.5 -0.8 q2 -1.2 4 0" />
            <path d="M2 -4.5 l3.5 -1" />
          </g>
          {m("M-2.5 4.4 q3 1.2 5.5 -1.4")}
        </g>
      );
    case "worry":
      return (
        <g>
          {eyes}
          <g stroke={C.ink} strokeWidth={1} {...sw}>
            <path d="M-6 -4 l4 -1.5" />
            <path d="M6 -4 l-4 -1.5" />
          </g>
          {m("M-3 5 q1 -1.2 2 0 q1 1.2 2 0 q1 -1.2 2 0")}
        </g>
      );
    case "focus":
      return (
        <g>
          {eyes}
          <g stroke={C.ink} strokeWidth={1.2} {...sw}>
            <path d="M-6 -4 h4" />
            <path d="M2 -4 h4" />
          </g>
          {m("M-2 4.6 h4")}
        </g>
      );
    case "sleep":
      return (
        <g>
          <g stroke={C.ink} strokeWidth={1.2} {...sw}>
            <path d="M-5.5 -0.5 q2 1.2 4 0" />
            <path d="M1.5 -0.5 q2 1.2 4 0" />
          </g>
          <ellipse cx={0} cy={4.6} rx={1.2} ry={1} fill={C.ink} />
        </g>
      );
    case "dizzy":
      return (
        <g>
          <g stroke={C.ink} strokeWidth={1.1} {...sw}>
            <path d="M-5.5 -2.5 l3 3 M-2.5 -2.5 l-3 3" />
            <path d="M2.5 -2.5 l3 3 M5.5 -2.5 l-3 3" />
          </g>
          {m("M-3 5 q1.5 -1.5 3 0 q1.5 1.5 3 0")}
        </g>
      );
    case "excited":
      return (
        <g>
          {[-3.6, 3.6].map((x) => (
            <path key={x} transform={`translate(${x} -1)`} d="M0 -2.4 L0.7 -0.7 L2.4 0 L0.7 0.7 L0 2.4 L-0.7 0.7 L-2.4 0 L-0.7 -0.7z" fill={C.ink} />
          ))}
          {m("M-3.5 2.6 q3.5 5 7 0z", C.ink)}
          {cheeks}
        </g>
      );
    case "meh":
      return (
        <g>
          <g stroke={C.ink} strokeWidth={1.2} {...sw}>
            <path d="M-5.5 -0.5 h4" />
            <path d="M1.5 -0.5 h4" />
          </g>
          {m("M-2.5 4.6 h5")}
        </g>
      );
    case "blush":
      return (
        <g>
          {closed}
          {m("M-2.5 3.6 q2.5 2.2 5 0")}
          <g fill={C.red} opacity={0.45}>
            <ellipse cx={-6} cy={2.6} rx={2.4} ry={1.6} />
            <ellipse cx={6} cy={2.6} rx={2.4} ry={1.6} />
          </g>
        </g>
      );
    case "zip":
      return (
        <g>
          {eyes}
          <path d="M-4 4.6 h8" stroke={C.ink} strokeWidth={1.2} />
          <g stroke={C.ink} strokeWidth={0.8}>
            {[-3, -1, 1, 3].map((x) => (
              <path key={x} d={`M${x} 3.4 v2.4`} />
            ))}
          </g>
        </g>
      );
    default: // happy
      return (
        <g>
          {eyes}
          {m("M-3 3 q3 3.4 6 0")}
          {cheeks}
        </g>
      );
  }
}

export const ARMS: Record<string, [string, string]> = {
  stand: ["M-7 -31 L-11 -19", "M7 -31 L11 -19"],
  armsUp: ["M-7 -31 L-13 -47", "M7 -31 L13 -47"],
  cheer: ["M-7 -31 L-11 -19", "M7 -31 L13 -47"],
  run: ["M-7 -31 L-14 -24", "M7 -31 L12 -38"],
  point: ["M-7 -31 L-11 -19", "M7 -31 L20 -32"],
  carry: ["M-7 -31 L-2 -24 L8 -26", "M7 -31 L12 -24 L18 -26"],
  think: ["M-7 -31 L-11 -19", "M7 -31 L9 -24 L4 -37"],
  head: ["M-7 -31 L-12 -40 L-8 -50", "M7 -31 L12 -40 L8 -50"],
  hips: ["M-7 -31 L-13 -25 L-8 -20", "M7 -31 L13 -25 L8 -20"],
  cross: ["M-7 -31 L-3 -25 L6 -27", "M7 -31 L3 -25 L-6 -27"],
  push: ["M-7 -31 L4 -30 L14 -30", "M7 -31 L14 -27 L20 -28"],
  wave: ["M-7 -31 L-11 -19", "M7 -31 L15 -38 L14 -48"],
  hold: ["M-7 -31 L-4 -24 L4 -24", "M7 -31 L9 -24 L4 -24"],
  pull: ["M-7 -31 L-6 -14", "M7 -31 L6 -14"],
  slump: ["M-7 -31 L-9 -16", "M7 -31 L9 -16"],
};

/** 오른손(그림 기준 오른쪽 팔 끝) 위치 — 손에 소품을 쥐여 줄 때 */
export function handPos(pose = "stand"): [number, number] {
  const d = pose === "sit" ? "M7 -31 L10 -22 L14 -22" : pose === "meditate" ? "M7 -31 L12 -20 L8 -12" : (ARMS[pose] ?? ARMS.stand)[1];
  const n = d.match(/-?\d+(\.\d+)?/g)!.map(Number);
  return [n[n.length - 2], n[n.length - 1]];
}

export function Person({ mood = "happy", pose = "stand", c = C.blue, hair = C.hair, t }: Opt) {
  const arms = ARMS[pose] ?? ARMS.stand;
  const legs =
    pose === "run"
      ? ["M-3 -18 L-6 -9 L-12 -3", "M3 -18 L8 -9 L6 0"]
      : pose === "sit" || pose === "meditate"
        ? ["M-3 -18 L8 -14 L8 -1", "M3 -18 L12 -15 L12 -1"]
        : pose === "slump" || pose === "pull"
          ? ["M-3 -18 L-9 -10 L-6 0", "M3 -18 L9 -10 L6 0"]
          : ["M-3 -18 L-4 0", "M3 -18 L4 0"];
  const legsFinal =
    pose === "meditate" ? ["M-3 -18 L-12 -8 L4 -6", "M3 -18 L12 -8 L-4 -6"] : legs;
  const armsFinal = pose === "meditate" ? ["M-7 -31 L-12 -20 L-8 -12", "M7 -31 L12 -20 L8 -12"] : pose === "sit" ? ["M-7 -31 L-4 -22 L6 -22", "M7 -31 L10 -22 L14 -22"] : arms;
  return (
    <g>
      <g stroke={C.pants} strokeWidth={5} fill="none" {...sw}>
        {legsFinal.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      <rect x={-8.5} y={-35} width={17} height={19} rx={6} fill={c} />
      <g stroke={c} strokeWidth={4.6} fill="none" {...sw}>
        {armsFinal.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      <g fill={C.skin}>
        {armsFinal.map((d) => {
          const nums = d.match(/-?\d+(\.\d+)?/g)!.map(Number);
          return <circle key={d} cx={nums[nums.length - 2]} cy={nums[nums.length - 1]} r={2.6} />;
        })}
      </g>
      <g transform="translate(0 -46)">
        <circle r={10.5} fill={C.skin} />
        <path d="M-10.8 -1 Q-11 -12 0 -12.5 Q11 -12 10.8 -1 Q8 -7 2 -7.5 Q-4 -5 -10.8 -1z" fill={hair} />
        <Face mood={mood} />
      </g>
      {t && <text y={-62} textAnchor="middle" fontSize={8} fontWeight={700} fill={C.ink}>{t}</text>}
    </g>
  );
}

// ───── 동물 ─────
export function Ox({ c = C.brown }: Opt) {
  return (
    <g>
      <g stroke="#6b4a2e" strokeWidth={4} {...sw}>
        <path d="M-14 -10 v10 M-6 -10 v10 M8 -10 v10 M15 -10 v10" />
      </g>
      <rect x={-20} y={-30} width={40} height={22} rx={10} fill={c} />
      <ellipse cx={-4} cy={-20} rx={6} ry={5} fill={C.white} opacity={0.7} />
      <path d="M20 -24 q8 4 4 12" stroke="#6b4a2e" strokeWidth={2} fill="none" {...sw} transform="scale(-1 1)" />
      <g transform="translate(22 -30)">
        <path d="M-6 -6 q-6 -4 -5 -10 M6 -6 q6 -4 5 -10" stroke="#e9dcc3" strokeWidth={3} fill="none" {...sw} />
        <rect x={-8} y={-8} width={16} height={18} rx={7} fill={c} />
        <ellipse cx={0} cy={6} rx={7} ry={5} fill="#f1b9a2" />
        <circle cx={-3.4} cy={-1} r={1.3} fill={C.ink} />
        <circle cx={3.4} cy={-1} r={1.3} fill={C.ink} />
        <circle cx={-2} cy={6} r={0.9} fill="#6b4a2e" />
        <circle cx={2} cy={6} r={0.9} fill="#6b4a2e" />
      </g>
    </g>
  );
}

export function Horse({ c = "#c9824a", c2 = "#5a3a22" }: Opt) {
  return (
    <g>
      <g stroke={c2} strokeWidth={3.6} {...sw}>
        <path d="M-15 -12 v12 M-8 -12 v12 M9 -12 v12 M15 -12 v12" />
      </g>
      <path d="M-20 -22 q-8 2 -8 12" stroke={c2} strokeWidth={3} fill="none" {...sw} />
      <rect x={-20} y={-30} width={38} height={19} rx={9} fill={c} />
      <path d="M12 -26 L22 -46 L30 -42 L22 -24z" fill={c} />
      <path d="M16 -30 L22 -46" stroke={c2} strokeWidth={4} {...sw} />
      <path d="M20 -46 l12 3 l1 7 l-9 -1z" fill={c} />
      <circle cx={26} cy={-42} r={1.2} fill={C.ink} />
    </g>
  );
}

export function Tiger({ c = C.orange }: Opt) {
  return (
    <g>
      <g stroke={c} strokeWidth={4.4} {...sw}>
        <path d="M-14 -10 v10 M-6 -10 v10 M8 -10 v10 M14 -10 v10" />
      </g>
      <path d="M-20 -22 q-10 -4 -10 -14" stroke={c} strokeWidth={3.4} fill="none" {...sw} />
      <rect x={-20} y={-28} width={38} height={20} rx={9} fill={c} />
      <g stroke={C.ink} strokeWidth={2} {...sw}>
        <path d="M-12 -28 v7 M-4 -28 v8 M4 -28 v7" />
      </g>
      <g transform="translate(22 -28)">
        <circle cx={-6} cy={-8} r={3} fill={c} />
        <circle cx={6} cy={-8} r={3} fill={c} />
        <circle r={10} fill={c} />
        <ellipse cx={0} cy={4} rx={6} ry={4} fill={C.white} />
        <circle cx={-3.6} cy={-2} r={1.3} fill={C.ink} />
        <circle cx={3.6} cy={-2} r={1.3} fill={C.ink} />
        <path d="M-1.5 2 h3 l-1.5 1.6z" fill={C.ink} />
        <path d="M-2 -9 v3 M2 -9 v3" stroke={C.ink} strokeWidth={1.4} {...sw} />
      </g>
    </g>
  );
}

export function Wolf({ c = "#8d96a3" }: Opt) {
  return (
    <g>
      <g stroke={c} strokeWidth={4} {...sw}>
        <path d="M-14 -10 v10 M-6 -10 v10 M8 -10 v10 M14 -10 v10" />
      </g>
      <path d="M-20 -22 q-12 0 -14 -8" stroke={c} strokeWidth={5} fill="none" {...sw} />
      <rect x={-20} y={-28} width={36} height={19} rx={9} fill={c} />
      <g transform="translate(20 -28)">
        <path d="M-7 -6 l-1 -10 l6 6z M7 -6 l1 -10 l-6 6z" fill={c} />
        <path d="M-9 -4 q0 -8 9 -8 q9 0 9 8 l6 6 q-6 4 -15 4 q-9 0 -9 -10z" fill={c} />
        <path d="M-2 4 l14 0 l-6 4z" fill={C.white} />
        <circle cx={-3} cy={-3} r={1.3} fill={C.ink} />
        <circle cx={4} cy={-3} r={1.3} fill={C.ink} />
        <circle cx={14} cy={2} r={1.4} fill={C.ink} />
      </g>
    </g>
  );
}

export function Bird({ c = "#f2b84a", pose }: Opt) {
  const fly = pose === "fly";
  return (
    <g>
      {!fly && <path d="M-2 6 v4 M2 6 v4" stroke="#c77b2a" strokeWidth={1.4} {...sw} />}
      <ellipse rx={9} ry={7.5} fill={c} />
      <path d={fly ? "M-4 -2 q-6 -12 6 -10 q-2 6 -6 10z" : "M-6 0 q4 6 10 2 q-4 -2 -10 -2z"} fill="#00000022" />
      <circle cx={4} cy={-2.4} r={1.3} fill={C.ink} />
      <path d="M8.5 -1 l5 1.6 l-5 1.4z" fill={C.orange} />
    </g>
  );
}

export function Swallow({ c = "#2f3b58" }: Opt) {
  return (
    <g>
      <path d="M-16 4 L-4 0 L-14 -2z" fill={c} />
      <path d="M-4 0 Q4 -6 14 -2 Q8 4 -4 0z" fill={c} />
      <path d="M2 -2 Q-2 -16 -10 -18 Q2 -14 8 -3z" fill={c} />
      <path d="M2 0 Q8 3 13 -1" stroke={C.white} strokeWidth={1.4} fill="none" />
      <circle cx={10} cy={-2.6} r={0.9} fill={C.white} />
    </g>
  );
}

export function Dragon({ c = C.green }: Opt) {
  return (
    <g>
      <path d="M-40 6 Q-28 -16 -14 0 Q0 16 14 -2 Q22 -12 30 -10" stroke={c} strokeWidth={9} fill="none" {...sw} />
      <g fill={C.gold}>
        {[[-34, -4], [-22, -8], [-6, 6], [8, 4]].map(([x, y]) => (
          <path key={x} transform={`translate(${x} ${y})`} d="M-3 0 l3 -6 l3 6z" />
        ))}
      </g>
      <g transform="translate(33 -12)">
        <path d="M-4 -6 q-4 -8 2 -10 M2 -6 q2 -9 8 -8" stroke={C.gold} strokeWidth={2} fill="none" {...sw} />
        <ellipse rx={9} ry={7} fill={c} />
        <path d="M4 1 h9 l-2 4 h-7z" fill={c} />
        <circle cx={1} cy={-2} r={1.6} fill={C.white} />
        <circle cx={1.4} cy={-2} r={0.8} fill={C.ink} />
        <path d="M10 3 q8 0 10 6" stroke={C.red} strokeWidth={1.4} fill="none" {...sw} />
      </g>
    </g>
  );
}

export function Bug() {
  return (
    <g>
      <path d="M-4 -2 l-4 -4 M4 -2 l4 -4 M-4 1 l-5 1 M4 1 l5 1 M-3 3 l-4 4 M3 3 l4 4" stroke={C.ink} strokeWidth={1} {...sw} />
      <ellipse rx={5} ry={4} fill={C.ink} />
      <circle cx={0} cy={-5} r={2.4} fill={C.ink} />
    </g>
  );
}

// ───── 사물 ─────
export function Book({ c = C.red }: Opt) {
  return (
    <g>
      <rect x={-11} y={-14} width={22} height={14} rx={1.5} fill={c} />
      <rect x={-9} y={-12} width={18} height={10} fill={C.paper} />
      <path d="M0 -12 v10" stroke={c} strokeWidth={1} />
      <path d="M-7 -9 h5 M-7 -6 h5 M2 -9 h5 M2 -6 h5" stroke={C.grey} strokeWidth={0.8} />
    </g>
  );
}

export function Books({ n = 4 }: Opt) {
  const cols = [C.red, C.blue, C.gold, C.green, C.purple, C.orange, C.pink];
  return (
    <g>
      {Array.from({ length: n }, (_, i) => (
        <rect key={i} x={-13 + ((i * 3) % 5) - 2} y={-6 * (i + 1)} width={26} height={5.4} rx={1} fill={cols[i % cols.length]} />
      ))}
    </g>
  );
}

export function Paper({ t, c = C.paper }: Opt) {
  return (
    <g>
      <rect x={-12} y={-16} width={24} height={30} rx={2} fill={c} stroke="#d8cfbd" strokeWidth={1} />
      {t ? (
        <text y={4} textAnchor="middle" fontSize={11} fontWeight={800} fill={C.red}>{t}</text>
      ) : (
        <path d="M-8 -9 h16 M-8 -4 h16 M-8 1 h12 M-8 6 h14" stroke={C.grey} strokeWidth={1} />
      )}
    </g>
  );
}

export function Pencil() {
  return (
    <g transform="rotate(-35)">
      <rect x={-2.5} y={-18} width={5} height={24} fill={C.gold} />
      <path d="M-2.5 6 L0 12 L2.5 6z" fill="#f1d3a8" />
      <path d="M-0.8 10 L0 12 L0.8 10z" fill={C.ink} />
      <rect x={-2.5} y={-21} width={5} height={3} fill={C.pink} />
    </g>
  );
}

export function Spear() {
  return (
    <g>
      <path d="M0 0 L0 -60" stroke={C.brown} strokeWidth={2.6} {...sw} />
      <path d="M0 -72 L4 -60 L-4 -60z" fill="#cfd6de" stroke="#8e98a3" strokeWidth={0.8} />
      <path d="M-3 -58 q3 4 6 0" stroke={C.red} strokeWidth={2} fill="none" />
    </g>
  );
}

export function Knife() {
  return (
    <g>
      <path d="M-14 -4 L10 -6 Q16 -2 10 2 L-14 2z" fill="#d7dde4" stroke="#8e98a3" strokeWidth={0.8} />
      <rect x={-26} y={-4} width={12} height={6} rx={2} fill={C.brown} />
    </g>
  );
}

export function Flag({ c = C.red }: Opt) {
  return (
    <g>
      <path d="M0 0 V-36" stroke={C.ink} strokeWidth={1.8} {...sw} />
      <path d="M0 -36 h16 l-4 6 l4 6 h-16z" fill={c} />
    </g>
  );
}

export function Bamboo({ h = 70 }: Opt) {
  const segs = Math.round(h / 14);
  return (
    <g>
      {Array.from({ length: segs }, (_, i) => (
        <rect key={i} x={-3.5} y={-(i + 1) * 14} width={7} height={13} rx={2} fill={C.green} />
      ))}
      <path d={`M3 -${h * 0.6} q10 -6 16 -2 q-8 4 -16 2z M-3 -${h * 0.8} q-10 -6 -16 -2 q8 4 16 2z M3 -${h - 4} q8 -8 14 -6 q-6 6 -14 6z`} fill={C.leaf} />
    </g>
  );
}

export function Sprout({ c = C.leaf, o }: Opt) {
  const wilt = o === 1;
  return (
    <g>
      <path d={wilt ? "M0 0 V-14 Q0 -22 6 -20" : "M0 0 V-14"} stroke={C.green} strokeWidth={1.8} fill="none" {...sw} />
      {wilt ? (
        <path d="M6 -20 q4 2 2 8 q-4 -2 -2 -8z" fill="#c9b36a" />
      ) : (
        <path d="M0 -14 q-9 -2 -10 -9 q8 0 10 9z M0 -14 q9 -2 10 -9 q-8 0 -10 9z" fill={c} />
      )}
    </g>
  );
}

export function Tree({ c = C.leaf }: Opt) {
  return (
    <g>
      <rect x={-3} y={-20} width={6} height={20} fill={C.brown} />
      <circle cx={0} cy={-30} r={14} fill={c} />
      <circle cx={-9} cy={-22} r={8} fill={c} />
      <circle cx={9} cy={-22} r={8} fill={c} />
    </g>
  );
}

export function Flower({ c = C.pink }: Opt) {
  return (
    <g>
      <path d="M0 0 V-12" stroke={C.green} strokeWidth={1.6} />
      <path d="M0 -6 q-5 -3 -6 0 q3 2 6 0z" fill={C.leaf} />
      <g transform="translate(0 -15)">
        {[0, 72, 144, 216, 288].map((a) => (
          <ellipse key={a} cx={0} cy={-3.6} rx={2.6} ry={3.4} fill={c} transform={`rotate(${a})`} />
        ))}
        <circle r={2} fill={C.gold} />
      </g>
    </g>
  );
}

export function Lotus() {
  return (
    <g>
      <ellipse cx={0} cy={0} rx={18} ry={3.5} fill={C.leaf} />
      {[-30, -12, 12, 30].map((a) => (
        <ellipse key={a} cx={0} cy={-9} rx={4.5} ry={10} fill="#f6a9c0" transform={`rotate(${a} 0 0)`} />
      ))}
      <ellipse cx={0} cy={-10} rx={4.5} ry={11} fill="#f3bfd0" />
    </g>
  );
}

export function Mountain({ c = "#8fb59a", c2 = C.white, w = 90, h = 60 }: Opt) {
  return (
    <g>
      <path d={`M${-w / 2} 0 L0 ${-h} L${w / 2} 0z`} fill={c} />
      <path d={`M${-w * 0.12} ${-h * 0.76} L0 ${-h} L${w * 0.12} ${-h * 0.76} l-4 3 l-4 -3 l-4 3z`} fill={c2} />
    </g>
  );
}

export function Sun({ c = C.gold }: Opt) {
  return (
    <g>
      <g stroke={c} strokeWidth={2.2} {...sw}>
        {Array.from({ length: 8 }, (_, i) => (
          <path key={i} d="M0 -15 V-20" transform={`rotate(${i * 45})`} />
        ))}
      </g>
      <circle r={11} fill={c} />
    </g>
  );
}

export function Moon({ c = "#f6dd85" }: Opt) {
  return <path d="M4 -12 A12 12 0 1 0 12 6 A10 10 0 1 1 4 -12z" fill={c} />;
}

export function Stars({ n = 4 }: Opt) {
  const pts = [[0, 0], [22, 8], [-18, 12], [40, -6], [-34, -4], [12, 22]].slice(0, n);
  return (
    <g fill={C.gold}>
      {pts.map(([x, y]) => (
        <path key={`${x}${y}`} transform={`translate(${x} ${y})`} d="M0 -4 L1 -1 L4 0 L1 1 L0 4 L-1 1 L-4 0 L-1 -1z" />
      ))}
    </g>
  );
}

export function Cloud({ c = C.white, o }: Opt) {
  return (
    <g>
      <path d="M-18 6 a8 8 0 0 1 4 -14 a11 11 0 0 1 20 -2 a8 8 0 0 1 12 8 a6 6 0 0 1 -2 8z" fill={c} />
      {o === 1 && (
        <g stroke={C.water} strokeWidth={1.8} {...sw}>
          <path d="M-10 12 l-2 6 M0 12 l-2 6 M10 12 l-2 6" />
        </g>
      )}
      {o === 2 && <path d="M2 8 l-5 9 h5 l-3 9" stroke={C.gold} strokeWidth={2.4} fill="none" {...sw} />}
    </g>
  );
}

export function Waves({ c = C.water, w = 200 }: Opt) {
  const n = Math.ceil(w / 20);
  let d = `M0 0`;
  for (let i = 0; i < n; i++) d += ` q5 -5 10 0 q5 5 10 0`;
  return (
    <g>
      <path d={`${d} V20 H0z`} fill={c} opacity={0.85} />
      <path d={d} stroke={C.white} strokeWidth={1.4} fill="none" opacity={0.7} />
    </g>
  );
}

export function Boat({ c = C.white, o }: Opt) {
  return (
    <g>
      <path d="M-24 -6 h48 l-8 10 h-32z" fill={C.brown} />
      {o !== 0 && (
        <>
          <path d="M0 -6 V-44" stroke={C.ink} strokeWidth={1.6} />
          <path d="M2 -42 Q22 -26 2 -10z" fill={c} stroke="#d7cfc0" strokeWidth={0.8} />
          <path d="M-2 -38 Q-14 -24 -2 -12z" fill={c} opacity={0.85} />
        </>
      )}
    </g>
  );
}

export function Flame({ c = C.orange }: Opt) {
  return (
    <g>
      <path d="M0 0 C-10 0 -10 -12 -4 -18 C-4 -12 0 -12 0 -16 C0 -22 6 -24 6 -24 C4 -18 12 -14 10 -6 C9 -2 5 0 0 0z" fill={c} />
      <path d="M0 0 C-4 0 -5 -5 -2 -9 C-1 -6 2 -7 2 -10 C5 -7 5 0 0 0z" fill={C.gold} />
    </g>
  );
}

export function Drops({ n = 3 }: Opt) {
  const pts = [[0, 0], [8, 6], [-7, 8], [14, -4], [-12, -2]].slice(0, n);
  return (
    <g fill="#7cc3f0">
      {pts.map(([x, y]) => (
        <path key={`${x}${y}`} transform={`translate(${x} ${y})`} d="M0 -4 q3 4 0 6 q-3 -2 0 -6z" />
      ))}
    </g>
  );
}

export function Bubble({ t = "", w, flip }: Opt) {
  const W = w ?? Math.max(24, t.length * 8 + 10);
  return (
    <g>
      <rect x={-W / 2} y={-11} width={W} height={20} rx={8} fill={C.white} stroke="#d8d2c6" strokeWidth={1} />
      <path d={flip ? "M6 8 l4 8 l2 -8" : "M-6 8 l-4 8 l-2 -8"} fill={C.white} stroke="#d8d2c6" strokeWidth={1} />
      <path d={flip ? "M5.5 7.5 h7" : "M-5.5 7.5 h-7"} stroke={C.white} strokeWidth={2} />
      <text y={3.6} textAnchor="middle" fontSize={9.5} fontWeight={700} fill={C.ink}>{t}</text>
    </g>
  );
}

export function Thought({ t = "", c }: Opt) {
  return (
    <g>
      <circle cx={-14} cy={16} r={2} fill={C.white} />
      <circle cx={-9} cy={11} r={3} fill={C.white} />
      <ellipse rx={20} ry={13} fill={c ?? C.white} />
      <text y={4} textAnchor="middle" fontSize={11} fontWeight={700} fill={C.ink}>{t}</text>
    </g>
  );
}

export function Heart({ c = C.red, o }: Opt) {
  return (
    <g>
      <path d="M0 8 C-14 -2 -10 -14 0 -7 C10 -14 14 -2 0 8z" fill={c} />
      {o === 1 && <path d="M0 -7 l-3 5 l4 3 l-2 6" stroke={C.white} strokeWidth={1.6} fill="none" {...sw} />}
    </g>
  );
}

export function Bolt({ c = C.gold }: Opt) {
  return <path d="M2 -14 L-6 2 h6 l-3 12 l10 -17 h-6 l3 -11z" fill={c} />;
}

export function Sparkle({ c = C.gold, n = 3 }: Opt) {
  const pts = [[0, 0, 1], [12, 8, 0.6], [-10, 10, 0.5], [14, -10, 0.5]].slice(0, n);
  return (
    <g fill={c}>
      {pts.map(([x, y, s]) => (
        <path key={`${x}${y}`} transform={`translate(${x} ${y}) scale(${s})`} d="M0 -10 Q1 -1 10 0 Q1 1 0 10 Q-1 1 -10 0 Q-1 -1 0 -10z" />
      ))}
    </g>
  );
}

export function Mark({ t = "?", c = C.ink }: Opt) {
  return <text textAnchor="middle" fontSize={22} fontWeight={900} fill={c} y={8}>{t}</text>;
}

export function Bulb({ o }: Opt) {
  return (
    <g>
      {o !== 0 && (
        <g stroke={C.gold} strokeWidth={2} {...sw}>
          {[-60, -30, 0, 30, 60].map((a) => (
            <path key={a} d="M0 -17 V-22" transform={`rotate(${a})`} />
          ))}
        </g>
      )}
      <path d="M-9 -2 a10 10 0 1 1 18 0 q-3 3 -3 7 h-12 q0 -4 -3 -7z" fill={C.gold} />
      <rect x={-5.5} y={6} width={11} height={5} rx={1.5} fill={C.grey} />
    </g>
  );
}

export function Zzz() {
  return (
    <g fill={C.purple} fontWeight={900}>
      <text x={0} y={0} fontSize={9}>z</text>
      <text x={6} y={-7} fontSize={11}>z</text>
      <text x={13} y={-16} fontSize={13}>Z</text>
    </g>
  );
}

export function Bowl({ c = C.red, o }: Opt) {
  return (
    <g>
      {o !== 0 && (
        <g stroke={C.grey} strokeWidth={1.2} fill="none" opacity={0.7} {...sw}>
          <path d="M-5 -14 q-3 -4 0 -8 M0 -14 q-3 -4 0 -8 M5 -14 q-3 -4 0 -8" />
        </g>
      )}
      <path d="M-10 -10 q2 -4 10 -4 q8 0 10 4z" fill={o === 2 ? "#f2a33a" : "#f6e0b0"} />
      <path d="M-12 -10 h24 q-2 10 -12 10 q-10 0 -12 -10z" fill={c} />
      <path d="M8 -20 L14 -8 M11 -21 L16 -9" stroke={C.brown} strokeWidth={1.2} {...sw} />
    </g>
  );
}

export function Bag({ c = C.pink }: Opt) {
  return (
    <g>
      <path d="M-5 -16 q0 -7 5 -7 q5 0 5 7" stroke={C.ink} strokeWidth={1.4} fill="none" />
      <rect x={-9} y={-17} width={18} height={17} rx={2} fill={c} />
    </g>
  );
}

export function Tag({ t = "¥9.9", c = C.gold }: Opt) {
  return (
    <g>
      <path d="M-18 -9 h28 l8 9 l-8 9 h-28z" fill={c} />
      <circle cx={10} cy={0} r={2} fill={C.white} />
      <text x={-4} y={3.6} textAnchor="middle" fontSize={10} fontWeight={900} fill={C.ink}>{t}</text>
    </g>
  );
}

export function Dumbbell({ s: _s, c = C.ink }: Opt) {
  return (
    <g>
      <rect x={-12} y={-1.5} width={24} height={3} fill={C.grey} />
      <rect x={-16} y={-6} width={5} height={12} rx={1.5} fill={c} />
      <rect x={11} y={-6} width={5} height={12} rx={1.5} fill={c} />
    </g>
  );
}

export function Barbell() {
  return (
    <g>
      <rect x={-34} y={-1.5} width={68} height={3} fill={C.grey} />
      <rect x={-30} y={-12} width={7} height={24} rx={2} fill={C.ink} />
      <rect x={-24} y={-9} width={5} height={18} rx={2} fill={C.ink} />
      <rect x={23} y={-12} width={7} height={24} rx={2} fill={C.ink} />
      <rect x={19} y={-9} width={5} height={18} rx={2} fill={C.ink} />
    </g>
  );
}

export function Mat({ c = C.purple }: Opt) {
  return <rect x={-26} y={-3} width={52} height={4} rx={2} fill={c} />;
}

export function Stairs({ n = 4, c = "#e3d6bf" }: Opt) {
  return (
    <g>
      {Array.from({ length: n }, (_, i) => (
        <rect key={i} x={-n * 9 + i * 18} y={-(i + 1) * 12} width={18} height={(i + 1) * 12} fill={c} stroke="#cbbb9f" strokeWidth={0.8} />
      ))}
    </g>
  );
}

export function Chart({ c = C.green }: Opt) {
  return (
    <g>
      <path d="M-24 0 H24 M-24 0 V-34" stroke={C.ink} strokeWidth={1.4} />
      {[8, 14, 22, 30].map((h, i) => (
        <rect key={i} x={-20 + i * 11} y={-h} width={8} height={h} rx={1} fill={c} opacity={0.5 + i * 0.15} />
      ))}
      <path d="M-20 -10 L-6 -16 L4 -22 L18 -36" stroke={C.red} strokeWidth={2.2} fill="none" {...sw} />
      <path d="M18 -36 l-7 1 l5 5z" fill={C.red} />
    </g>
  );
}

export function Phone({ c = C.ink, t }: Opt) {
  return (
    <g>
      <rect x={-7} y={-12} width={14} height={24} rx={3} fill={c} />
      <rect x={-5.5} y={-9.5} width={11} height={18} rx={1} fill={C.sky} />
      {t && <text y={2.4} textAnchor="middle" fontSize={6} fontWeight={800} fill={C.ink}>{t}</text>}
    </g>
  );
}

export function Clock({ c = C.white }: Opt) {
  return (
    <g>
      <circle r={12} fill={c} stroke={C.ink} strokeWidth={2} />
      <path d="M0 0 V-8 M0 0 L5 3" stroke={C.ink} strokeWidth={1.8} {...sw} />
      <circle r={1.2} fill={C.red} />
    </g>
  );
}

export function Calendar({ t = "D-1" }: Opt) {
  return (
    <g>
      <rect x={-13} y={-13} width={26} height={26} rx={3} fill={C.white} stroke="#d8d2c6" />
      <rect x={-13} y={-13} width={26} height={8} rx={3} fill={C.red} />
      <text y={8} textAnchor="middle" fontSize={9} fontWeight={900} fill={C.ink}>{t}</text>
    </g>
  );
}

export function Scale({ o = 0 }: Opt) {
  const tilt = o;
  return (
    <g>
      <path d="M0 0 V-30 M-10 0 h20" stroke={C.ink} strokeWidth={2} {...sw} />
      <g transform={`translate(0 -30) rotate(${tilt})`}>
        <path d="M-24 0 H24" stroke={C.ink} strokeWidth={2} {...sw} />
        <path d="M-24 0 l-6 12 h12z M24 0 l-6 12 h12z" fill="none" stroke={C.grey} strokeWidth={1} />
        <path d="M-32 12 h16 q-2 4 -8 4 q-6 0 -8 -4z M16 12 h16 q-2 4 -8 4 q-6 0 -8 -4z" fill={C.gold} />
      </g>
    </g>
  );
}

export function Needle() {
  return (
    <g>
      <path d="M-20 0 L18 -1 L20 0 L18 1z" fill="#c7ced6" stroke="#8e98a3" strokeWidth={0.6} />
      <ellipse cx={-16} cy={0} rx={2.2} ry={0.8} fill={C.white} />
    </g>
  );
}

export function Scribble({ c = C.ink }: Opt) {
  return <path d="M-14 0 q4 -10 8 0 t8 0 t8 0 q-12 -8 -20 4 q10 6 18 -6" stroke={c} strokeWidth={1.6} fill="none" {...sw} />;
}

export function Magnifier() {
  return (
    <g>
      <path d="M7 7 L16 16" stroke={C.brown} strokeWidth={4} {...sw} />
      <circle r={9} fill="#dff1fb" opacity={0.8} stroke={C.ink} strokeWidth={2.4} />
    </g>
  );
}

export function Trophy() {
  return (
    <g>
      <path d="M-10 -26 h20 v6 q0 10 -10 12 q-10 -2 -10 -12z" fill={C.gold} />
      <path d="M-10 -22 q-7 0 -6 5 q1 4 7 4 M10 -22 q7 0 6 5 q-1 4 -7 4" stroke={C.gold} strokeWidth={2} fill="none" />
      <rect x={-2} y={-8} width={4} height={4} fill={C.gold} />
      <rect x={-8} y={-4} width={16} height={4} rx={1} fill={C.brown} />
    </g>
  );
}

export function Plum() {
  return (
    <g>
      <path d="M-20 0 Q-6 -12 18 -20" stroke={C.brown} strokeWidth={2.4} fill="none" {...sw} />
      {[[-12, -6], [0, -12], [12, -17]].map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <circle r={4.4} fill="#9ccb5a" />
          <path d="M0 -4 q3 -4 6 -2" stroke={C.green} strokeWidth={1.2} fill="none" />
        </g>
      ))}
    </g>
  );
}

export function Gift({ c = C.red }: Opt) {
  return (
    <g>
      <rect x={-11} y={-18} width={22} height={18} rx={1.5} fill={c} />
      <rect x={-12.5} y={-22} width={25} height={6} rx={1.5} fill={c} />
      <path d="M0 -22 V0" stroke={C.gold} strokeWidth={3} />
      <path d="M0 -22 q-8 -8 -8 -2 q0 3 8 2 q8 1 8 -2 q0 -6 -8 2z" fill={C.gold} />
    </g>
  );
}

export function Laptop() {
  return (
    <g>
      <rect x={-14} y={-20} width={28} height={18} rx={2} fill={C.ink} />
      <rect x={-12} y={-18} width={24} height={14} fill="#bfe1f6" />
      <path d="M-18 -2 h36 l-3 3 h-30z" fill={C.grey} />
    </g>
  );
}

export function Coffee() {
  return (
    <g>
      <path d="M-4 -16 q-3 -4 0 -7 M2 -16 q-3 -4 0 -7" stroke={C.grey} strokeWidth={1.2} fill="none" />
      <path d="M-7 -14 h14 l-2 14 h-10z" fill={C.white} stroke="#d8d2c6" />
      <path d="M7 -11 q5 0 4 4 q-1 3 -5 2" stroke="#d8d2c6" strokeWidth={1.6} fill="none" />
    </g>
  );
}

export function Sofa({ c = C.purple }: Opt) {
  return (
    <g>
      <rect x={-34} y={-24} width={68} height={14} rx={6} fill={c} opacity={0.75} />
      <rect x={-38} y={-14} width={76} height={12} rx={5} fill={c} />
      <path d="M-32 -2 v4 M32 -2 v4" stroke={C.ink} strokeWidth={2} />
    </g>
  );
}

export function Battery({ o = 1 }: Opt) {
  const lv = Math.max(0, Math.min(1, o));
  const col = lv > 0.6 ? C.green : lv > 0.25 ? C.gold : C.red;
  return (
    <g>
      <rect x={-14} y={-7} width={26} height={14} rx={3} fill={C.white} stroke={C.ink} strokeWidth={1.8} />
      <rect x={12} y={-3} width={3} height={6} rx={1} fill={C.ink} />
      <rect x={-12} y={-5} width={22 * lv} height={10} rx={1.5} fill={col} />
    </g>
  );
}

export function Wheel() {
  return (
    <g>
      <circle r={34} fill="none" stroke={C.grey} strokeWidth={4} />
      <g stroke={C.grey} strokeWidth={1.4}>
        {[0, 45, 90, 135].map((a) => (
          <path key={a} d="M-34 0 H34" transform={`rotate(${a})`} />
        ))}
      </g>
      <path d="M-8 40 L0 0 L8 40" stroke={C.ink} strokeWidth={3} fill="none" />
    </g>
  );
}

export function Treadmill() {
  return (
    <g>
      <path d="M-30 -4 h52 l8 -4" stroke={C.ink} strokeWidth={4} fill="none" {...sw} />
      <path d="M22 -8 L28 -40 h8" stroke={C.ink} strokeWidth={3} fill="none" {...sw} />
      <rect x={-30} y={-3} width={52} height={3} fill={C.grey} />
    </g>
  );
}

export function Mirror() {
  return (
    <g>
      <ellipse cx={0} cy={-26} rx={14} ry={20} fill="#dff1fb" stroke={C.gold} strokeWidth={3} />
      <path d="M-6 -36 l8 -8 M-2 -28 l10 -10" stroke={C.white} strokeWidth={2} {...sw} />
      <path d="M0 -6 V0 M-8 0 h16" stroke={C.gold} strokeWidth={3} {...sw} />
    </g>
  );
}

export function Ufo() {
  return (
    <g>
      <path d="M-14 6 L-24 30 h48 L14 6z" fill={C.gold} opacity={0.35} />
      <ellipse cx={0} cy={-2} rx={11} ry={9} fill="#bfe1f6" />
      <ellipse cx={0} cy={4} rx={26} ry={7} fill={C.grey} />
      <g fill={C.gold}>
        {[-16, -6, 6, 16].map((x) => (
          <circle key={x} cx={x} cy={5} r={1.8} />
        ))}
      </g>
    </g>
  );
}

export function Carpet() {
  return (
    <g>
      <path d="M-30 0 q15 -6 30 0 t30 0 l-4 6 q-13 -6 -26 0 t-26 0z" fill={C.red} />
      <path d="M-28 2 q14 -5 28 0 t28 0" stroke={C.gold} strokeWidth={1.2} fill="none" />
    </g>
  );
}

export function Castle() {
  return (
    <g fill="#e9d3a7">
      <rect x={-30} y={-24} width={60} height={24} />
      <rect x={-8} y={-40} width={16} height={18} />
      <path d="M-8 -40 q8 -16 16 0z" fill={C.gold} />
      <rect x={-34} y={-34} width={8} height={34} />
      <path d="M-34 -34 q4 -10 8 0z" fill={C.gold} />
      <rect x={26} y={-34} width={8} height={34} />
      <path d="M26 -34 q4 -10 8 0z" fill={C.gold} />
      <path d="M-5 0 v-10 q5 -6 10 0 v10z" fill="#a5743f" />
    </g>
  );
}

export function Wall({ w = 40, h = 60 }: Opt) {
  const rows = Math.floor(h / 10);
  return (
    <g>
      <rect x={-w / 2} y={-h} width={w} height={h} fill="#c8684c" />
      <g stroke="#f3e3d3" strokeWidth={1}>
        {Array.from({ length: rows }, (_, i) => (
          <path key={i} d={`M${-w / 2} ${-h + (i + 1) * 10} H${w / 2}`} />
        ))}
        {Array.from({ length: rows }, (_, i) => (
          <path key={`v${i}`} d={`M${i % 2 ? -w / 4 : w / 4} ${-h + i * 10} v10 M${i % 2 ? w / 4 : -w / 4 + 0.01} ${-h + i * 10} v0`} />
        ))}
      </g>
    </g>
  );
}

export function Frame({ c = C.gold, t, o }: Opt) {
  return (
    <g>
      <rect x={-18} y={-22} width={36} height={30} fill={c} />
      <rect x={-14} y={-18} width={28} height={22} fill={o === 1 ? "#f3e6ff" : C.sky} />
      {o === 1 ? (
        <g transform="translate(0 4) scale(0.4)">
          <Person mood="cool" c={C.pink} />
        </g>
      ) : o === 2 ? (
        <g transform="translate(0 4) scale(0.4)">
          <Person mood="meh" c={C.grey} />
        </g>
      ) : (
        <>
          <path d="M-14 4 L-4 -8 L4 0 L8 -4 L14 4z" fill={C.leaf} />
          <circle cx={7} cy={-11} r={3} fill={C.gold} />
        </>
      )}
      {t && <text y={20} textAnchor="middle" fontSize={8} fontWeight={800} fill={C.ink}>{t}</text>}
    </g>
  );
}

export function Stamp({ t = "确" }: Opt) {
  return (
    <g>
      <rect x={-14} y={-14} width={28} height={28} rx={4} fill="none" stroke={C.red} strokeWidth={3} />
      <text y={7} textAnchor="middle" fontSize={20} fontWeight={900} fill={C.red}>{t}</text>
    </g>
  );
}

export function Megaphone() {
  return (
    <g>
      <path d="M-10 -5 L10 -14 V14 L-10 5z" fill={C.red} />
      <rect x={-16} y={-5} width={7} height={10} rx={2} fill={C.ink} />
      <path d="M14 -8 q6 8 0 16 M18 -12 q9 12 0 24" stroke={C.ink} strokeWidth={1.4} fill="none" {...sw} />
    </g>
  );
}

export function Umbrella({ c = C.red }: Opt) {
  return (
    <g>
      <path d="M-20 0 Q-20 -18 0 -18 Q20 -18 20 0 q-5 -4 -10 0 q-5 -4 -10 0 q-5 -4 -10 0 q-5 -4 -10 0z" fill={c} />
      <path d="M0 0 V18 q0 4 -4 4" stroke={C.ink} strokeWidth={1.6} fill="none" {...sw} />
    </g>
  );
}

export function Trash() {
  return (
    <g>
      <rect x={-10} y={-20} width={20} height={20} rx={2} fill={C.grey} />
      <rect x={-12} y={-23} width={24} height={4} rx={1.5} fill="#7b848e" />
      <path d="M-4 -16 v12 M0 -16 v12 M4 -16 v12" stroke="#7b848e" strokeWidth={1.4} />
    </g>
  );
}

export function Pad() {
  return (
    <g>
      <rect x={-14} y={-7} width={28} height={14} rx={7} fill={C.ink} />
      <path d="M-8 0 h6 M-5 -3 v6" stroke={C.white} strokeWidth={1.6} />
      <circle cx={6} cy={-2} r={1.6} fill={C.red} />
      <circle cx={9} cy={2} r={1.6} fill={C.gold} />
    </g>
  );
}

export function Broom() {
  return (
    <g transform="rotate(20)">
      <path d="M0 -40 V-6" stroke={C.brown} strokeWidth={2.4} {...sw} />
      <path d="M-7 0 L-4 -8 h8 L7 0z" fill={C.gold} />
    </g>
  );
}

export function Tape() {
  return (
    <g>
      <path d="M-40 0 H40" stroke={C.gold} strokeWidth={5} />
      <path d="M-40 0 H40" stroke={C.ink} strokeWidth={5} strokeDasharray="5 5" />
    </g>
  );
}

export function Notes() {
  return (
    <g fill={C.purple}>
      <path d="M0 0 a3 2.4 0 1 1 -1 -3 V-14 l8 -2 V-4 a3 2.4 0 1 1 -1 -3 V-12 l-6 1.5z" />
      <path transform="translate(14 -10)" d="M0 0 a3 2.4 0 1 1 -1 -3 V-10 h1 q2 3 4 3" />
    </g>
  );
}

export function Guqin() {
  return (
    <g>
      <path d="M-30 0 Q-30 -6 -24 -6 H26 Q32 -6 32 0z" fill="#a5743f" />
      <g stroke="#f6e6c6" strokeWidth={0.6}>
        <path d="M-26 -4 H30 M-26 -2.5 H30 M-26 -1 H30" />
      </g>
    </g>
  );
}

export function Network() {
  const pts = [[-24, -6], [-8, -22], [10, -10], [24, -26], [20, 4], [-6, 8]];
  const edges = [[0, 1], [1, 2], [2, 3], [2, 4], [4, 5], [5, 0], [1, 3], [5, 2]];
  return (
    <g>
      <g stroke={C.blue} strokeWidth={1.6} opacity={0.7}>
        {edges.map(([a, b]) => (
          <path key={`${a}${b}`} d={`M${pts[a][0]} ${pts[a][1]} L${pts[b][0]} ${pts[b][1]}`} />
        ))}
      </g>
      {pts.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={4} fill={[C.red, C.gold, C.green, C.purple, C.blue, C.orange][i]} />
      ))}
    </g>
  );
}

export function Arrow({ c = C.red, w = 30 }: Opt) {
  return (
    <g>
      <path d={`M${-w / 2} 0 H${w / 2 - 4}`} stroke={c} strokeWidth={3} {...sw} />
      <path d={`M${w / 2} 0 l-8 -5 v10z`} fill={c} />
    </g>
  );
}

export function Curly({ c = C.red }: Opt) {
  return (
    <g>
      <path d="M-40 10 C-30 -20 -10 30 0 0 S20 -30 10 -10 S30 10 34 -14" stroke={c} strokeWidth={2.4} strokeDasharray="5 4" fill="none" {...sw} />
      <path d="M34 -14 l-7 1 l4 6z" fill={c} />
    </g>
  );
}

export function Wind({ c = "#ffffff" }: Opt) {
  return (
    <g stroke={c} strokeWidth={2} fill="none" opacity={0.9} {...sw}>
      <path d="M-20 -6 H8 q6 0 6 -5 q0 -4 -4 -4" />
      <path d="M-26 2 H14 q6 0 6 5 q0 4 -4 4" />
      <path d="M-14 10 H2" />
    </g>
  );
}

export function Speed({ c = C.grey }: Opt) {
  return (
    <g stroke={c} strokeWidth={2} {...sw}>
      <path d="M0 -10 h-16 M2 0 h-22 M0 10 h-16" />
    </g>
  );
}

export function Confetti() {
  const cols = [C.red, C.gold, C.blue, C.green, C.pink, C.purple];
  const pts = [[-30, -10], [-18, -24], [-4, -14], [10, -26], [24, -12], [34, -24], [-26, 4], [18, 2]];
  return (
    <g>
      {pts.map(([x, y], i) => (
        <rect key={i} x={x} y={y} width={4} height={7} rx={1} fill={cols[i % cols.length]} transform={`rotate(${i * 37} ${x} ${y})`} />
      ))}
    </g>
  );
}

export function Cave() {
  return (
    <g>
      <path d="M-40 0 Q-40 -56 0 -56 Q40 -56 40 0z" fill="#6f6a72" />
      <path d="M-22 0 Q-22 -34 0 -34 Q22 -34 22 0z" fill="#fff6d6" />
    </g>
  );
}

export function Desk() {
  return (
    <g>
      <rect x={-26} y={-24} width={52} height={4} fill={C.brown} />
      <path d="M-22 -20 V0 M22 -20 V0" stroke={C.brown} strokeWidth={3} />
    </g>
  );
}

export function Shelf() {
  const items = [C.red, C.gold, C.blue, C.pink, C.green, C.purple];
  return (
    <g>
      <rect x={-34} y={-56} width={68} height={56} fill="#e9d9bd" />
      <path d="M-34 -38 H34 M-34 -19 H34" stroke="#c9b48e" strokeWidth={2} />
      {[0, 1, 2].map((r) =>
        items.map((c, i) => (
          <rect key={`${r}${i}`} x={-30 + i * 11} y={-52 + r * 19} width={8} height={12} rx={2} fill={items[(i + r * 2) % items.length]} />
        )),
      )}
    </g>
  );
}

export function Ticket({ t = "TICKET" }: Opt) {
  return (
    <g>
      <path d="M-20 -9 h40 v6 a3 3 0 0 0 0 6 v6 h-40 v-6 a3 3 0 0 0 0 -6z" fill={C.gold} />
      <text y={3} textAnchor="middle" fontSize={7} fontWeight={900} fill={C.ink}>{t}</text>
    </g>
  );
}

export function Coin({ c = C.gold }: Opt) {
  return (
    <g>
      <circle r={7} fill={c} stroke="#c99a12" strokeWidth={1.4} />
      <text y={3} textAnchor="middle" fontSize={8} fontWeight={900} fill="#8a6408">¥</text>
    </g>
  );
}

export function Cassette() {
  return (
    <g>
      <rect x={-18} y={-11} width={36} height={22} rx={2} fill={C.ink} />
      <rect x={-13} y={-7} width={26} height={9} rx={1} fill={C.paper} />
      <circle cx={-6} cy={-2.5} r={2.6} fill={C.ink} />
      <circle cx={6} cy={-2.5} r={2.6} fill={C.ink} />
      <path d="M-18 -11 l-6 -6 M18 -11 l6 -6 M-20 -16 l4 8" stroke="#cfcfcf" strokeWidth={0.6} />
    </g>
  );
}

export function Road() {
  return (
    <g>
      <path d="M-100 0 H100" stroke="#d6c7a7" strokeWidth={10} />
      <path d="M-96 0 H96" stroke={C.white} strokeWidth={1.4} strokeDasharray="8 7" />
    </g>
  );
}

export function Ground({ c = "#d9ecc6" }: Opt) {
  return <rect x={0} y={0} width={200} height={20} fill={c} />;
}

export function Ribbon() {
  return (
    <g>
      <path d="M0 0 V-40 M40 0 V-40" stroke={C.ink} strokeWidth={1.6} />
      <path d="M0 -26 Q20 -20 40 -26" stroke={C.red} strokeWidth={2.4} fill="none" />
    </g>
  );
}

export function Rope() {
  return (
    <g>
      <path d="M0 -60 V-10" stroke={C.brown} strokeWidth={1.4} />
      <g transform="translate(0 0)">
        <Heart c={C.red} />
      </g>
    </g>
  );
}

export function Text({ t = "", c = C.ink, w = 12 }: Opt) {
  return <text textAnchor="middle" fontSize={w} fontWeight={800} fill={c}>{t}</text>;
}

export const PRIMS: Record<string, (o: Opt) => ReactNode> = {
  P: Person, ox: Ox, horse: Horse, tiger: Tiger, wolf: Wolf, bird: Bird, swallow: Swallow, dragon: Dragon, bug: Bug,
  book: Book, books: Books, paper: Paper, pencil: Pencil, spear: Spear, knife: Knife, flag: Flag, bamboo: Bamboo,
  sprout: Sprout, tree: Tree, flower: Flower, lotus: Lotus, mountain: Mountain, sun: Sun, moon: Moon, stars: Stars,
  cloud: Cloud, waves: Waves, boat: Boat, flame: Flame, drops: Drops, bubble: Bubble, thought: Thought, heart: Heart,
  bolt: Bolt, sparkle: Sparkle, mark: Mark, bulb: Bulb, zzz: Zzz, bowl: Bowl, bag: Bag, tag: Tag, dumbbell: Dumbbell,
  barbell: Barbell, mat: Mat, stairs: Stairs, chart: Chart, phone: Phone, clock: Clock, calendar: Calendar, scale: Scale,
  needle: Needle, scribble: Scribble, magnifier: Magnifier, trophy: Trophy, plum: Plum, gift: Gift, laptop: Laptop,
  coffee: Coffee, sofa: Sofa, battery: Battery, wheel: Wheel, treadmill: Treadmill, mirror: Mirror, ufo: Ufo,
  carpet: Carpet, castle: Castle, wall: Wall, frame: Frame, stamp: Stamp, megaphone: Megaphone, umbrella: Umbrella,
  trash: Trash, pad: Pad, broom: Broom, tape: Tape, notes: Notes, guqin: Guqin, network: Network, arrow: Arrow,
  curly: Curly, wind: Wind, speed: Speed, confetti: Confetti, cave: Cave, desk: Desk, shelf: Shelf, ticket: Ticket,
  coin: Coin, cassette: Cassette, road: Road, ground: Ground, ribbon: Ribbon, rope: Rope, text: Text,
};
