"use client";

// 홈 맨 위 '거리 산책' — 중국 도시의 랜드마크가 보이는 거리를 내 아바타와 다른 학생들 아바타가 걸어 다닌다.
// 도시는 날마다 바뀌고, 📍를 누르면 다음 도시로. 다른 학생은 이름 없이 모습만(/api/avatar/street).
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "@/i18n/routing";
import ChineseAvatar, { type AvatarLooks } from "@/components/avatar/ChineseAvatar";
import { useAvatar } from "@/components/avatar/use-avatar";
import { useHskData } from "@/lib/hsk-practice/data";

type City = {
  id: string;
  zh: string;
  ko: string;
  spot: string;
  sky: [string, string];
  landmark: () => ReactNode;
  sides: () => ReactNode;
};

const W = 1200;
const GROUND = 206;

/* ── 공용 소품 ── */
function Wires() {
  return (
    <g stroke="#3a3436" strokeWidth="1.1" fill="none" opacity="0.45">
      <path d="M0 40 Q300 92 600 70 T1200 46" />
      <path d="M0 58 Q320 112 640 86 T1200 70" />
      <path d="M180 0 Q420 60 700 52" />
    </g>
  );
}
function TrafficLight({ x, red = true }: { x: number; red?: boolean }) {
  return (
    <g>
      <rect x={x - 2} y={110} width="4" height={GROUND - 110} fill="#2d2a2e" />
      <rect x={x - 9} y={112} width="18" height="40" rx="4" fill="#1f1c20" />
      <circle cx={x} cy={124} r="5" fill={red ? "#ff4d3d" : "#4a2420"} />
      <circle cx={x} cy={140} r="5" fill={red ? "#1f3a26" : "#3cd26a"} />
    </g>
  );
}
function Lamp({ x }: { x: number }) {
  return (
    <g>
      <rect x={x - 1.6} y={100} width="3.2" height={GROUND - 100} fill="#3a3436" />
      <path d={`M${x} 102 q14 -8 26 0`} stroke="#3a3436" strokeWidth="3" fill="none" />
      <ellipse cx={x + 26} cy={104} rx="7" ry="3.5" fill="#ffe7a8" />
    </g>
  );
}
function Windows({ x, y, cols, rows, w = 16, h = 20, gx = 12, gy = 14, fill = "#f6e3c4", lit = 0.25 }: { x: number; y: number; cols: number; rows: number; w?: number; h?: number; gx?: number; gy?: number; fill?: string; lit?: number }) {
  const out: ReactNode[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      out.push(
        <rect key={`${r}-${c}`} x={x + c * (w + gx)} y={y + r * (h + gy)} width={w} height={h} rx="1.5" fill={(r * 7 + c * 3) % 10 < lit * 10 ? "#ffd98a" : fill} opacity="0.9" />,
      );
  return <g>{out}</g>;
}
function Sign({ x, y, text, bg = "#1f1c20", fg = "#fff4d8", vertical = false, size = 15 }: { x: number; y: number; text: string; bg?: string; fg?: string; vertical?: boolean; size?: number }) {
  if (vertical) {
    const chars = [...text];
    return (
      <g>
        <rect x={x} y={y} width={size + 10} height={chars.length * (size + 4) + 8} rx="3" fill={bg} />
        {chars.map((ch, i) => (
          <text key={i} x={x + (size + 10) / 2} y={y + 4 + (i + 1) * (size + 4) - 3} textAnchor="middle" fontSize={size} fontWeight="800" fill={fg} fontFamily="'Noto Sans SC', sans-serif">
            {ch}
          </text>
        ))}
      </g>
    );
  }
  const len = [...text].length;
  return (
    <g>
      <rect x={x} y={y} width={len * (size + 4) + 16} height={size + 12} rx="3" fill={bg} />
      <text x={x + 8} y={y + size + 3} fontSize={size} fontWeight="800" fill={fg} letterSpacing="4" fontFamily="'Noto Sans SC', sans-serif">
        {text}
      </text>
    </g>
  );
}

/* ── 도시들 ── */
const CITIES: City[] = [
  {
    id: "shanghai",
    zh: "上海",
    ko: "상하이",
    spot: "南京东路에서 본 东方明珠",
    sky: ["#bcd3ea", "#f6e7d6"],
    landmark: () => (
      <g>
        {/* 멀리 빌딩 */}
        <rect x="660" y="80" width="34" height="126" fill="#c9cdd6" />
        <path d="M720 206 V60 L742 40 L764 60 V206 Z" fill="#b9c0cc" />
        <rect x="490" y="110" width="40" height="96" fill="#cfd3db" />
        {/* 동방명주 */}
        <g fill="#e9c9b8">
          <path d="M586 206 L596 150 L604 150 L594 206 Z M614 206 L604 150 L612 150 L622 206 Z" />
          <rect x="596" y="40" width="5" height="150" />
          <rect x="603" y="40" width="5" height="150" />
        </g>
        <circle cx="602" cy="166" r="20" fill="#d98a96" />
        <circle cx="602" cy="166" r="20" fill="url(#cw-pearl)" />
        <circle cx="602" cy="74" r="14" fill="#d98a96" />
        <circle cx="602" cy="74" r="14" fill="url(#cw-pearl)" />
        <circle cx="602" cy="34" r="5" fill="#d98a96" />
        <rect x="601" y="2" width="2.4" height="30" fill="#c7a99a" />
        {[100, 120, 140].map((y) => (
          <rect key={y} x="594" y={y} width="16" height="5" rx="2" fill="#e2bfae" />
        ))}
      </g>
    ),
    sides: () => (
      <g>
        {/* 왼쪽: 붉은 벽돌 건물 + 上海小吃 */}
        <path d="M0 0 H250 L270 20 V206 H0 Z" fill="#b5523f" />
        <Windows x={22} y={20} cols={6} rows={4} w={22} h={26} gx={14} gy={16} fill="#e9d6c4" />
        <path d="M0 150 H270" stroke="#e8dccb" strokeWidth="3" />
        <Sign x={18} y={160} text="上海小吃" bg="#231f22" size={18} />
        {/* 오른쪽: 석조 기둥 건물 */}
        <path d="M940 10 H1200 V206 H930 Z" fill="#cdbba0" />
        <rect x="930" y="10" width="270" height="12" fill="#b9a687" />
        {[950, 990, 1030, 1070, 1110, 1150].map((x) => (
          <rect key={x} x={x} y={60} width="12" height="146" fill="#d9c9b0" stroke="#b09d80" />
        ))}
        <Windows x={964} y={30} cols={6} rows={1} w={18} h={22} gx={22} fill="#8f8170" />
        <rect x="820" y="70" width="100" height="136" fill="#d6c7ae" />
        <Windows x={832} y={84} cols={3} rows={3} w={18} h={22} gx={14} gy={14} fill="#9a8c7a" />
        <rect x="280" y="96" width="90" height="110" fill="#d3c2a6" />
        <Windows x={292} y={108} cols={3} rows={3} w={14} h={18} gx={12} gy={12} fill="#9a8c7a" />
      </g>
    ),
  },
  {
    id: "beijing",
    zh: "北京",
    ko: "베이징",
    spot: "胡同 너머의 天坛 祈年殿",
    sky: ["#c7dbe9", "#f3e9da"],
    landmark: () => (
      <g>
        <rect x="520" y="182" width="164" height="10" fill="#efe9de" />
        <rect x="534" y="172" width="136" height="10" fill="#f5f0e6" />
        <rect x="548" y="162" width="108" height="10" fill="#efe9de" />
        {[
          [602, 150, 62, 14],
          [602, 116, 50, 13],
          [602, 84, 38, 12],
        ].map(([cx, y, rx, h], i) => (
          <g key={i}>
            <rect x={cx - rx * 0.62} y={y} width={rx * 1.24} height={i === 0 ? 12 : 20} fill="#a8322e" />
            <path d={`M${cx - rx} ${y} Q${cx} ${y - h * 2} ${cx + rx} ${y} Z`} fill="#2f5a8c" />
            <path d={`M${cx - rx} ${y} H${cx + rx}`} stroke="#d8b04a" strokeWidth="2" />
          </g>
        ))}
        <circle cx="602" cy="56" r="5" fill="#d8b04a" />
      </g>
    ),
    sides: () => (
      <g>
        {/* 회색 벽돌 담 · 붉은 대문 · 등롱 · 나무 */}
        <rect x="0" y="120" width="330" height="86" fill="#8e8d8f" />
        <path d="M0 120 H330 L320 108 H10 Z" fill="#5e5a5c" />
        <rect x="120" y="150" width="46" height="56" fill="#a8322e" />
        <circle cx="134" cy="178" r="2.5" fill="#d8b04a" />
        <circle cx="152" cy="178" r="2.5" fill="#d8b04a" />
        <rect x="870" y="128" width="330" height="78" fill="#8e8d8f" />
        <path d="M870 128 H1200 V116 H880 Z" fill="#5e5a5c" />
        <rect x="1010" y="152" width="46" height="54" fill="#a8322e" />
        {[60, 230, 940, 1120].map((x) => (
          <g key={x}>
            <path d={`M${x} 100 v10`} stroke="#3a3436" strokeWidth="1.5" />
            <ellipse cx={x} cy={120} rx="10" ry="12" fill="#e0453a" />
            <rect x={x - 6} y={106} width="12" height="3" fill="#d8b04a" />
          </g>
        ))}
        <rect x="380" y="120" width="8" height="86" fill="#6b4b33" />
        <circle cx="384" cy="104" r="40" fill="#7fa86a" opacity="0.85" />
        <rect x="800" y="126" width="8" height="80" fill="#6b4b33" />
        <circle cx="804" cy="112" r="34" fill="#8db677" opacity="0.85" />
      </g>
    ),
  },
  {
    id: "hongkong",
    zh: "香港",
    ko: "홍콩",
    spot: "旺角 간판 사이로 보이는 中银大厦",
    sky: ["#b9c9e6", "#f4dfe0"],
    landmark: () => (
      <g>
        <path d="M380 206 Q500 120 620 150 Q720 110 860 206 Z" fill="#9db59a" opacity="0.6" />
        <rect x="470" y="70" width="34" height="136" fill="#aab4c6" />
        <path d="M560 206 V60 L600 8 L640 60 V206 Z" fill="#a7b6cc" />
        <path d="M560 60 L640 140 M640 60 L560 140 M560 140 L640 206 M640 140 L560 206 M600 8 L600 206" stroke="#e8eef6" strokeWidth="1.6" />
        <rect x="680" y="40" width="40" height="166" fill="#c3cad6" />
        <path d="M680 40 L700 20 L720 40 Z" fill="#c3cad6" />
      </g>
    ),
    sides: () => (
      <g>
        <rect x="0" y="0" width="230" height="206" fill="#c98f7a" />
        <Windows x={14} y={16} cols={5} rows={5} w={22} h={18} gx={20} gy={14} fill="#e9d6c4" lit={0.4} />
        <rect x="230" y="40" width="120" height="166" fill="#d9b48c" />
        <Windows x={242} y={52} cols={3} rows={4} w={18} h={16} gx={18} gy={14} fill="#f1e2cc" lit={0.4} />
        <Sign x={196} y={40} text="茶餐廳" vertical bg="#c8102e" size={16} />
        <Sign x={320} y={70} text="押" vertical bg="#1f3c78" size={20} />
        <rect x="900" y="10" width="300" height="196" fill="#b9a3b5" />
        <Windows x={914} y={26} cols={6} rows={5} w={20} h={18} gx={26} gy={14} fill="#efe2ea" lit={0.4} />
        <Sign x={880} y={50} text="金行" vertical bg="#e3a32b" fg="#3a1d00" size={18} />
        <Sign x={1060} y={150} text="港式奶茶" bg="#1f1c20" fg="#ffdf6b" size={15} />
      </g>
    ),
  },
  {
    id: "guangzhou",
    zh: "广州",
    ko: "광저우",
    spot: "骑楼 거리에서 본 广州塔",
    sky: ["#c6d6ef", "#f7e4cf"],
    landmark: () => (
      <g>
        <path d="M584 206 Q600 120 590 60 L614 60 Q604 120 620 206 Z" fill="#c9d0e0" />
        <path d="M584 206 Q598 140 592 60 M620 206 Q606 140 612 60" stroke="#9aa6c0" strokeWidth="1.5" fill="none" />
        {[80, 100, 120, 140, 160, 180].map((y) => (
          <path key={y} d={`M${588 + Math.abs(130 - y) * 0.05} ${y} H${616 - Math.abs(130 - y) * 0.05}`} stroke="#9aa6c0" strokeWidth="1" />
        ))}
        <rect x="600" y="8" width="4" height="52" fill="#b8c2d8" />
        <circle cx="602" cy="60" r="3" fill="#e46b9b" />
        <rect x="480" y="120" width="44" height="86" fill="#d2d6df" />
        <rect x="690" y="100" width="40" height="106" fill="#d2d6df" />
      </g>
    ),
    sides: () => (
      <g>
        {/* 骑楼: 아래층 아케이드 */}
        <rect x="0" y="40" width="330" height="166" fill="#e6c99a" />
        <Windows x={18} y={56} cols={6} rows={2} w={30} h={26} gx={22} gy={16} fill="#f5ead6" />
        {[0, 66, 132, 198, 264].map((x) => (
          <path key={x} d={`M${x + 6} 206 V156 Q${x + 33} 128 ${x + 60} 156 V206 Z`} fill="#6b4b33" opacity="0.55" />
        ))}
        <Sign x={30} y={128} text="广州酒家" bg="#a8322e" size={14} />
        <rect x="870" y="50" width="330" height="156" fill="#a9c7b8" />
        <Windows x={888} y={66} cols={6} rows={2} w={30} h={26} gx={22} gy={16} fill="#eef3ee" />
        {[870, 936, 1002, 1068, 1134].map((x) => (
          <path key={x} d={`M${x + 6} 206 V160 Q${x + 33} 132 ${x + 60} 160 V206 Z`} fill="#3f5a4e" opacity="0.5" />
        ))}
      </g>
    ),
  },
  {
    id: "xian",
    zh: "西安",
    ko: "시안",
    spot: "回民街 끝에 선 钟楼",
    sky: ["#d3dcea", "#f6e1c4"],
    landmark: () => (
      <g>
        <rect x="530" y="150" width="144" height="56" fill="#9d8a73" />
        <path d="M584 206 V180 Q602 164 620 180 V206 Z" fill="#5b4a3b" />
        {[
          [602, 150, 70, 22],
          [602, 116, 54, 20],
          [602, 84, 40, 18],
        ].map(([cx, y, hw, h], i) => (
          <g key={i}>
            <rect x={cx - hw * 0.7} y={y - h} width={hw * 1.4} height={h} fill="#a8322e" />
            <path d={`M${cx - hw - 8} ${y - h} Q${cx} ${y - h - 16} ${cx + hw + 8} ${y - h} L${cx + hw - 4} ${y - h - 10} H${cx - hw + 4} Z`} fill="#4f6b5a" />
          </g>
        ))}
        <circle cx="602" cy="52" r="4" fill="#d8b04a" />
      </g>
    ),
    sides: () => (
      <g>
        <rect x="0" y="70" width="320" height="136" fill="#8b5e3c" />
        <path d="M-10 70 H330 L310 52 H10 Z" fill="#3e3a36" />
        <Windows x={20} y={90} cols={5} rows={1} w={40} h={30} gx={22} fill="#f2d9a8" lit={0.6} />
        <Sign x={30} y={140} text="肉夹馍" bg="#a8322e" size={16} />
        <Sign x={180} y={140} text="凉皮" bg="#1f1c20" fg="#ffdf6b" size={16} />
        <rect x="880" y="80" width="320" height="126" fill="#9a6a45" />
        <path d="M870 80 H1210 L1190 62 H890 Z" fill="#3e3a36" />
        <Windows x={900} y={100} cols={5} rows={1} w={40} h={30} gx={22} fill="#f2d9a8" lit={0.6} />
        {[50, 290, 920, 1160].map((x) => (
          <g key={x}>
            <ellipse cx={x} cy={64} rx="9" ry="11" fill="#e0453a" />
            <rect x={x - 5} y={51} width="10" height="3" fill="#d8b04a" />
          </g>
        ))}
      </g>
    ),
  },
];

function Street({ city }: { city: City }) {
  return (
    <svg viewBox={`0 0 ${W} 260`} preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full" aria-hidden>
      <defs>
        <linearGradient id="cw-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={city.sky[0]} />
          <stop offset="1" stopColor={city.sky[1]} />
        </linearGradient>
        <radialGradient id="cw-pearl" cx="0.35" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={W} height="260" fill="url(#cw-sky)" />
      {city.landmark()}
      {city.sides()}
      <Wires />
      <TrafficLight x={860} />
      <Lamp x={400} />
      {/* 인도 · 차도 · 횡단보도 */}
      <rect y={GROUND} width={W} height="14" fill="#cfc6b8" />
      <rect y={GROUND + 14} width={W} height={260 - GROUND - 14} fill="#6f6a70" />
      {Array.from({ length: 14 }, (_, i) => (
        <rect key={i} x={360 + i * 34} y={GROUND + 22} width="20" height="30" fill="#f4f1ea" opacity="0.85" />
      ))}
    </svg>
  );
}

/* ── 걷는 사람(아바타 상반신만, 걸음에 맞춰 살짝 흔들림) + 말풍선 ── */
type Say = { z: string; h: string; k: string };

function Bubble({ say }: { say: Say }) {
  // 신조어 부분만 굵게
  const at = say.z.indexOf(say.h);
  return (
    <span className="cw-say" role="status" title={say.k}>
      <span lang="zh" className="font-cn">
        {at >= 0 ? (
          <>
            {say.z.slice(0, at)}
            <b className="text-seal">{say.h}</b>
            {say.z.slice(at + say.h.length)}
          </>
        ) : (
          say.z
        )}
      </span>
      <span className="cw-say-ko">{say.k}</span>
    </span>
  );
}

function Walker({ looks, size, dur, delay, left, me, lane, say, extra }: { looks: AvatarLooks; size: number; dur: number; delay: number; left: boolean; me?: boolean; lane: number; say?: Say | null; extra?: boolean }) {
  const body = (
    <div className="cw-walker" style={{ width: size }}>
      {say && <Bubble say={say} />}
      {me && !say && <span className="cw-me">나</span>}
      <div className={`cw-bob ${left ? "cw-left" : ""}`}>
        <ChineseAvatar looks={looks} size={size} animated={false} bare title={me ? "내 아바타" : "다른 학생 아바타"} />
      </div>
    </div>
  );
  return (
    <div
      className={`cw-track${extra ? " cw-extra" : ""}`}
      style={{
        animationDuration: `${dur}s`,
        animationDelay: `${-delay}s`,
        animationDirection: left ? "reverse" : "normal",
        bottom: lane === 0 ? "9%" : "0%",
        zIndex: say ? 5 : lane === 0 ? 1 : 2,
      }}
    >
      {me ? (
        <Link href="/gacha" aria-label="내 아바타 꾸미러 가기">
          {body}
        </Link>
      ) : (
        body
      )}
    </div>
  );
}

// 다른 학생이 적을 때 채우는 행인
const NPC: AvatarLooks[] = [
  { gender: "female", hair: "h14", top: "t10" },
  { gender: "male", hair: "h02", top: "t03" },
  { gender: "female", hair: "h16", top: "t12" },
  { gender: "male", hair: "h07", top: "t05" },
  { gender: "female", hair: "h12", top: "t09" },
];

function dayIndex(n: number) {
  const d = new Date();
  const start = new Date(d.getFullYear(), 0, 0);
  return Math.floor((d.getTime() - start.getTime()) / 86400000) % n;
}

export default function CityWalk() {
  const { state: av } = useAvatar();
  const { data: hsk } = useHskData("trend");
  // 지금 말하는 사람(걷는 사람 번호, -1 = 나)과 대사
  const [talk, setTalk] = useState<{ who: number; say: Say } | null>(null);
  const [others, setOthers] = useState<AvatarLooks[] | null>(null);
  const [ci, setCi] = useState(() => dayIndex(CITIES.length));

  useEffect(() => {
    try {
      const saved = localStorage.getItem("cw-city");
      if (saved) {
        const i = CITIES.findIndex((c) => c.id === saved);
        if (i >= 0) setCi(i);
      }
    } catch {}
    fetch("/api/avatar/street")
      .then((r) => (r.ok ? r.json() : { walkers: [] }))
      .then((j) => setOthers(j.walkers ?? []))
      .catch(() => setOthers([]));
  }, []);

  const city = CITIES[ci];
  const crowd = useMemo(() => {
    const list = [...(others ?? [])];
    for (const n of NPC) if (list.length < 5) list.push(n);
    return list.slice(0, 6);
  }, [others]);

  // 몇 초마다 두 사람을 골라 신조어 대화(조사해 둔 신조어 예문 대화)를 주고받는다
  const lines = useMemo(() => {
    const out: { h: string; k: string; d: { z: string; k: string }[] }[] = [];
    for (const t of hsk?.trend ?? []) {
      const d = (t.d ?? []).filter((x) => x.z.length <= 22).slice(0, 3);
      if (d.length >= 2 && /[\u4e00-\u9fff]/.test(t.h)) out.push({ h: t.h, k: t.k, d: d.map((x) => ({ z: x.z, k: x.k })) });
    }
    return out;
  }, [hsk]);
  useEffect(() => {
    if (!lines.length || !others) return;
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    let alive = true;
    const timers: ReturnType<typeof setTimeout>[] = [];
    // 좁은 화면에선 4명만 걷는다(나머지는 숨김) — 말하는 사람도 그 안에서
    const narrow = window.matchMedia?.("(max-width: 640px)").matches;
    const n = Math.min(narrow ? 4 : 6, Math.max(others.length, 5));
    const round = () => {
      if (!alive) return;
      const conv = lines[Math.floor(Math.random() * lines.length)];
      const a = Math.floor(Math.random() * n);
      // 가끔은 내 아바타도 끼어든다
      const b = Math.random() < 0.3 ? -1 : (a + 1 + Math.floor(Math.random() * (n - 1))) % n;
      conv.d.forEach((line, i) => {
        timers.push(setTimeout(() => alive && setTalk({ who: i % 2 ? b : a, say: { z: line.z, h: conv.h, k: line.k } }), i * 2800));
      });
      timers.push(setTimeout(() => alive && setTalk(null), conv.d.length * 2800));
      timers.push(setTimeout(round, conv.d.length * 2800 + 3500));
    };
    timers.push(setTimeout(round, 1500));
    return () => {
      alive = false;
      timers.forEach(clearTimeout);
    };
  }, [lines, others]);

  const next = () => {
    const n = (ci + 1) % CITIES.length;
    setCi(n);
    try {
      localStorage.setItem("cw-city", CITIES[n].id);
    } catch {}
  };

  return (
    <section aria-label={`${city.ko} 거리 산책`} className="relative overflow-hidden rounded-xl3 border border-hairline shadow-hsk" style={{ height: "clamp(190px, 21vw, 300px)" }}>
      <Street city={city} />
      <button
        type="button"
        onClick={next}
        className="absolute left-3 top-3 z-10 rounded-full bg-white/85 px-3 py-1 text-[12px] font-bold text-ink shadow-sm backdrop-blur hover:bg-white"
        title="다음 도시로"
      >
        📍 <span lang="zh" className="font-cn">{city.zh}</span> {city.ko} · <span className="font-normal text-bodytx">{city.spot}</span> ›
      </button>
      {others &&
        crowd.map((l, i) => (
          <Walker key={i} looks={l} size={i % 2 ? 54 : 60} dur={34 + ((i * 7) % 18)} delay={(i * 13) % 40} left={i % 2 === 1} lane={i % 2} say={talk?.who === i ? talk.say : null} extra={i >= 4} />
        ))}
      {av?.looks && <Walker me looks={av.looks} size={66} dur={46} delay={8} left={false} lane={1} say={talk?.who === -1 ? talk.say : null} />}
    </section>
  );
}
