// 신조어 상황 그림 — 성어 그림과 같은 인물(아바타)이 표정·자세로 상황을 연기하고,
// 단어마다 고른 소품(이모지)이 옆과 위에 놓인다. 분야 색으로 배경과 옷 색을 맞춘다.
import { Person } from "./prims";
import { TREND_SCENES } from "./trend-scenes";
import { TREND_POSE } from "./trend-pose";

// 사람 모양 이모지는 아바타가 대신 연기하므로 소품에서 뺀다
const PERSONISH = /[\u{1F3C3}\u{1F3C4}\u{1F3CA}\u{1F3CB}\u{1F466}-\u{1F469}\u{1F46B}-\u{1F46F}\u{1F474}-\u{1F478}\u{1F481}\u{1F482}\u{1F483}\u{1F486}\u{1F487}\u{1F574}\u{1F575}\u{1F57A}\u{1F645}-\u{1F64B}\u{1F64D}\u{1F64E}\u{1F6B6}\u{1F926}\u{1F937}\u{1F9CD}-\u{1F9CF}\u{1F9D1}-\u{1F9DD}\u{1F9D8}\u{1FAC2}]/u;
// 얼굴 이모지는 아바타 표정과 겹치므로 소품에서 뺀다
const FACE = /[\u{1F600}-\u{1F64F}\u{1F910}-\u{1F92F}\u{1F970}-\u{1F97A}\u{1FAE0}-\u{1FAE8}\u{1F971}\u{1F974}\u{1F975}\u{1F976}\u{1F92A}\u{1F635}]/u;
const HAIRS = ["#2d2a32", "#5a3a22", "#2d2a32", "#8a5a2b", "#2d2a32", "#3a2b48"];

function hash(s: string) {
  let x = 7;
  for (const ch of s) x = (x * 31 + (ch.codePointAt(0) ?? 0)) >>> 0;
  return x;
}

export default function TrendArt({ h, c1 = "#ec6440", c2 = "#ffab8c", e = "✨", className }: { h: string; c1?: string; c2?: string; e?: string; className?: string }) {
  const emo = (TREND_SCENES[h] ?? ["✨", "💬", "🔥"]).filter((x) => !PERSONISH.test(x) && !FACE.test(x));
  for (const f of [e, "💬", "✨", "⭐"]) if (emo.length < 3 && !emo.includes(f) && !PERSONISH.test(f)) emo.push(f);
  const [mood, pose, mood2] = TREND_POSE[h] ?? ["happy", "stand"];
  const hs = hash(h);
  const hair = HAIRS[hs % HAIRS.length];
  const gid = `ta-${hs.toString(36)}`;
  const lie = pose === "lie";
  const two = !!mood2;

  return (
    <svg viewBox="0 0 200 120" className={className} role="img" aria-label={`${h} 상황 그림`}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c2} stopOpacity={0.45} />
          <stop offset="1" stopColor="#fffaf5" stopOpacity={1} />
        </linearGradient>
      </defs>
      <rect width="200" height="120" fill="#fffaf5" />
      <rect width="200" height="120" fill={`url(#${gid})`} />
      <rect y="104" width="200" height="16" fill={c1} opacity={0.18} />
      {/* 배경 무늬 */}
      <g fill={c1} opacity={0.16}>
        <circle cx={18} cy={18} r={4} />
        <circle cx={186} cy={70} r={3} />
        <circle cx={112} cy={12} r={3} />
      </g>

      {two ? (
        <>
          <g transform={`translate(62 104)`}>
            <Person mood={mood} pose={lie ? "stand" : pose} c={c1} hair={hair} />
          </g>
          <g transform={`translate(138 104) scale(-1 1)`}>
            <Person mood={mood2} pose="stand" c={hs % 2 ? "#8b6fd8" : "#3fa36b"} hair={HAIRS[(hs >> 3) % HAIRS.length]} />
          </g>
          <circle cx={100} cy={44} r={20} fill="#ffffff" opacity={0.85} />
          <text x={100} y={56} textAnchor="middle" fontSize={30}>{emo[0]}</text>
          <text x={30} y={34} textAnchor="middle" fontSize={20} className="cn-float">{emo[1]}</text>
          <text x={172} y={34} textAnchor="middle" fontSize={20} className="cn-float-2">{emo[2]}</text>
        </>
      ) : (
        <>
          {(pose === "sit" || pose === "meditate") && (
            <g transform="translate(74 104)">
              {pose === "sit" ? (
                <>
                  <rect x={-8} y={-17} width={20} height={4} rx={2} fill="#9a6b45" />
                  <path d="M-5 -13 V0 M9 -13 V0" stroke="#9a6b45" strokeWidth={2.4} />
                </>
              ) : (
                <rect x={-18} y={-3} width={36} height={4} rx={2} fill={c2} />
              )}
            </g>
          )}
          <g transform={lie ? "translate(96 101) rotate(-90)" : "translate(74 104)"}>
            <Person mood={mood} pose={lie ? "stand" : pose} c={c1} hair={hair} />
          </g>
          <ellipse cx={146} cy={103} rx={26} ry={4} fill="#000000" opacity={0.06} />
          <text x={146} y={98} textAnchor="middle" fontSize={44}>{emo[0]}</text>
          <text x={32} y={40} textAnchor="middle" fontSize={22} className="cn-float">{emo[1]}</text>
          <text x={168} y={30} textAnchor="middle" fontSize={20} className="cn-float-2">{emo[2]}</text>
        </>
      )}
    </svg>
  );
}
