// 꾸미기 아바타 — 사용자가 준 레이어 시트(민머리 기본 몸·머리·상의, public/avatar)를 겹치고,
// 뽑기로 모은 중국풍 의상·모자·소품·배경(SVG 도안)을 그 위에 얹는다.
// 움직임은 CSS 키프레임(globals.css 의 .cav-*)뿐이라 JS·네트워크 비용이 없다: 숨쉬기·눈 깜빡임·모자 살랑·소품 들썩.
// prefers-reduced-motion 이면 멈춘다.
import { useId, type ReactNode } from "react";
import { AVATAR_ASSETS } from "./assets";

export type AvatarSlot = "hat" | "outfit" | "acc" | "bg";
export type AvatarGender = "female" | "male";
export type AvatarLooks = Partial<Record<AvatarSlot, string | null>> & {
  gender?: AvatarGender | null;
  /** 머리 모양(HAIRSTYLES id) — 뽑기 없이 누구나 고를 수 있다 */
  hair?: string | null;
  /** 머리 색(HAIR_COLORS id) */
  hairColor?: string | null;
  /** 기본 상의(TOPS id, t00 = 파란 티셔츠) — 무료 */
  top?: string | null;
};

/** 아이템 한 줄 설명(지역·민족 의상 소개) */
export const COSTUME_NOTE: Record<string, string> = {
  cos_outfit_tangzhuang: "중국식 매듭 단추(盘扣)와 차이나 칼라가 있는 상의. 설날에 많이 입어요.",
  cos_outfit_zhongshan: "쑨원(孙中山)의 이름을 딴 근대 정장. 주머니 네 개와 단추 다섯 개.",
  cos_outfit_qipao: "1920~30년대 상하이에서 유행한 몸에 맞는 치파오(海派旗袍).",
  cos_outfit_xiangyun: "광둥 순더 지역의 비단 샹윈사(香云纱). 입을수록 윤이 나는 여름옷.",
  cos_outfit_tibetan: "고원의 추위에 맞춘 넉넉한 장포. 허리띠와 색 띠 장식이 특징.",
  cos_outfit_mongol: "몽골족의 긴 겉옷 델(蒙古袍). 말 타기 좋게 옆이 트이고 띠를 맵니다.",
  cos_outfit_dai: "윈난 시솽반나 다이족 여성의 짧은 상의와 긴 통치마.",
  cos_outfit_atlas: "신장 위구르족의 무지개빛 홀치기염색 비단 아틀라스(艾德莱斯).",
  cos_outfit_miao: "구이저우 묘족의 명절 옷. 은 목걸이와 화려한 자수가 특징.",
  cos_outfit_opera: "경극 배우의 무대 의상. 길게 늘어진 흰 소매 수수(水袖)로 감정을 표현해요.",
  cos_hat_bun: "머리를 틀어 올리고 비녀(发簪)를 꽂은 고전 머리.",
  cos_hat_waves: "옛 상하이 영화 포스터 속 웨이브 단발.",
  cos_hat_doppa: "위구르족의 네모난 자수 꽃모자 도파(朵帕).",
  cos_hat_hakka: "객가 여성이 밭일할 때 쓰는 테두리 천 달린 양모(凉帽).",
  cos_hat_mongol: "초원의 바람을 막는 몽골족 털모자, 꼭대기에 붉은 술.",
  cos_hat_tibetan: "금실로 수놓은 장족 금화모(金花帽).",
  cos_hat_miao: "물소 뿔 모양의 묘족 은관(银角). 명절과 혼례에 써요.",
  cos_acc_fan: "문인의 접부채(折扇). 시나 그림을 써 넣기도 해요.",
  cos_acc_bubbletea: "요즘 중국 거리 어디서나 보이는 쩐주나이차.",
  cos_acc_lantern: "설과 원소절을 밝히는 홍등롱.",
  cos_acc_dimsum: "광둥 아침 차 문화 '얌차(早茶)'의 대나무 찜기.",
  cos_acc_umbrella: "저장·장쑤 강남의 기름 먹인 종이우산(油纸伞).",
  cos_acc_mask: "쓰촨 천극 변검(变脸)의 검보. 순식간에 얼굴이 바뀌어요.",
  cos_bg_greatwall: "베이징 바다링·무톈위 만리장성.",
  cos_bg_guilin: "'계림산수갑천하'의 카르스트 봉우리와 리강.",
  cos_bg_bund: "상하이 와이탄에서 본 루자쭈이 야경과 둥팡밍주.",
  cos_bg_canton: "광저우 주장 강변의 캔톤타워(小蛮腰).",
};

const SKIN = "#fbe0cf";
const SKIN_SHADE = "#f2c6ae";
const LINE = "#d39a84";
const HAIR = "#2b2421";
const HAIR_HI = "#5a4038";
const TORSO = "M33 141 L37 100 Q60 86 83 100 L87 141 Z";

function Torso({ fill, children }: { fill: string; children?: ReactNode }) {
  return (
    <g>
      <path d={TORSO} fill={fill} />
      {children}
    </g>
  );
}

const OUTFITS: Record<string, () => ReactNode> = {
  base: () => (
    <Torso fill="#8fb3c9">
      <path d="M52 92 Q60 99 68 92" fill="none" stroke="#6f93a8" strokeWidth="2" />
    </Torso>
  ),
  cos_outfit_tangzhuang: () => (
    <Torso fill="#c0392b">
      <rect x="53" y="90" width="14" height="5" rx="2" fill="#a52d22" />
      {[102, 110, 118, 126].map((y) => (
        <path key={y} d={`M55 ${y} H65`} stroke="#f4c542" strokeWidth="2" strokeLinecap="round" />
      ))}
      <path d="M60 95 V141" stroke="#f4c542" strokeWidth="1" />
    </Torso>
  ),
  cos_outfit_zhongshan: () => (
    <Torso fill="#4a5a63">
      <path d="M51 90 L60 100 L69 90" fill="#3b4950" />
      {[104, 112, 120, 128, 136].map((y) => (
        <circle key={y} cx="60" cy={y} r="1.3" fill="#c9d2d6" />
      ))}
      <rect x="42" y="104" width="10" height="8" rx="1" fill="none" stroke="#3b4950" strokeWidth="1.5" />
      <rect x="68" y="104" width="10" height="8" rx="1" fill="none" stroke="#3b4950" strokeWidth="1.5" />
      <rect x="41" y="124" width="12" height="9" rx="1" fill="none" stroke="#3b4950" strokeWidth="1.5" />
      <rect x="67" y="124" width="12" height="9" rx="1" fill="none" stroke="#3b4950" strokeWidth="1.5" />
    </Torso>
  ),
  cos_outfit_qipao: () => (
    <Torso fill="#2c4a8a">
      <rect x="53" y="88" width="14" height="7" rx="2" fill="#24407a" />
      <path d="M60 95 Q66 100 76 102" fill="none" stroke="#e9c46a" strokeWidth="2" />
      {[
        [45, 112],
        [70, 120],
        [52, 132],
        [76, 134],
        [40, 128],
      ].map(([x, y]) => (
        <g key={`${x}${y}`} fill="#f2a7c3">
          <circle cx={x} cy={y} r="2.4" />
          <circle cx={x + 2.5} cy={y + 1} r="1.6" fill="#f7d1df" />
        </g>
      ))}
    </Torso>
  ),
  cos_outfit_xiangyun: () => (
    <Torso fill="#3b2a24">
      <rect x="53" y="89" width="14" height="6" rx="2" fill="#2c1f1b" />
      <path d="M44 104 Q48 120 44 138 M76 104 Q72 120 76 138" stroke="#6b5045" strokeWidth="3" fill="none" opacity="0.7" />
      {[101, 109, 117, 125, 133].map((y) => (
        <circle key={y} cx="60" cy={y} r="1.5" fill="#c49a6c" />
      ))}
    </Torso>
  ),
  cos_outfit_tibetan: () => (
    <Torso fill="#7a2e2e">
      <path d="M48 90 Q60 104 74 90 L72 96 Q60 108 50 96 Z" fill="#f5f0e6" />
      {["#d9372a", "#2a9d58", "#f2c230", "#2f6db5"].map((c, i) => (
        <rect key={c} x="35" y={126 + i * 3.5} width="50" height="3.5" fill={c} />
      ))}
      <rect x="37" y="116" width="46" height="5" fill="#e0a43a" />
    </Torso>
  ),
  cos_outfit_mongol: () => (
    <Torso fill="#2f6db5">
      <path d="M52 90 Q62 98 66 112" fill="none" stroke="#f2c230" strokeWidth="3" />
      <rect x="36" y="117" width="48" height="7" fill="#e8742c" />
      <path d="M44 141 V124 M76 141 V124" stroke="#f2c230" strokeWidth="2" />
    </Torso>
  ),
  cos_outfit_dai: () => (
    <Torso fill="#f6c1cf">
      <rect x="35" y="112" width="50" height="29" fill="#2a9d8f" />
      {[118, 126, 134].map((y) => (
        <path key={y} d={`M35 ${y} L40 ${y - 3} L45 ${y} L50 ${y - 3} L55 ${y} L60 ${y - 3} L65 ${y} L70 ${y - 3} L75 ${y} L80 ${y - 3} L85 ${y}`} fill="none" stroke="#f2e3a0" strokeWidth="1.5" />
      ))}
      <rect x="35" y="110" width="50" height="3" fill="#e9c46a" />
    </Torso>
  ),
  cos_outfit_atlas: () => (
    <Torso fill="#d9372a">
      {["#f2c230", "#2f6db5", "#2a9d58", "#f2c230", "#2f6db5"].map((c, i) => (
        <path
          key={i}
          d={`M${40 + i * 9} 98 l3 6 -3 6 3 6 -3 6 3 6 -3 6 3 6`}
          fill="none"
          stroke={c}
          strokeWidth="3"
        />
      ))}
    </Torso>
  ),
  cos_outfit_miao: () => (
    <Torso fill="#23264a">
      {[0, 1, 2].map((i) => (
        <path key={i} d={`M${46 - i * 3} ${94 + i * 5} Q60 ${106 + i * 6} ${74 + i * 3} ${94 + i * 5}`} fill="none" stroke="#dfe3ea" strokeWidth="2.5" />
      ))}
      {[48, 56, 64, 72].map((x) => (
        <circle key={x} cx={x} cy="116" r="1.6" fill="#dfe3ea" />
      ))}
      <rect x="35" y="126" width="50" height="6" fill="#d9372a" />
      <rect x="35" y="132" width="50" height="3" fill="#f2c230" />
    </Torso>
  ),
  cos_outfit_opera: () => (
    <g>
      <path d={TORSO} fill="#c0392b" />
      <circle cx="60" cy="116" r="9" fill="none" stroke="#f2c230" strokeWidth="2" />
      <path d="M55 116 Q60 109 65 116 Q60 123 55 116" fill="#f2c230" />
      <rect x="36" y="128" width="48" height="5" fill="#2a9d58" />
      <path d="M33 128 Q24 136 22 141 L34 141 Z M87 122 Q98 130 100 141 L86 141 Z" fill="#fbf7f0" />
    </g>
  ),
};

const HATS: Record<string, () => ReactNode> = {
  cos_hat_bun: () => (
    <g>
      <circle cx="60" cy="27" r="9" fill={HAIR} />
      <path d="M48 24 L74 30" stroke="#e9c46a" strokeWidth="2" strokeLinecap="round" />
      <circle cx="74" cy="34" r="2" fill="#d9372a" />
    </g>
  ),
  cos_hat_waves: () => (
    <g fill={HAIR}>
      <path d="M35 58 Q30 70 38 76 Q36 66 41 60 Z" />
      <path d="M85 58 Q90 70 82 76 Q84 66 79 60 Z" />
      <path d="M38 44 Q46 34 58 38 Q50 42 46 50 Z" />
      <circle cx="78" cy="42" r="3" fill="#e9c46a" />
    </g>
  ),
  cos_hat_doppa: () => (
    <g>
      <path d="M42 38 Q60 22 78 38 L76 44 Q60 38 44 44 Z" fill="#1f5c4a" />
      {[50, 60, 70].map((x) => (
        <circle key={x} cx={x} cy="35" r="2" fill="#fbf7f0" />
      ))}
    </g>
  ),
  cos_hat_hakka: () => (
    <g>
      <ellipse cx="60" cy="34" rx="30" ry="7" fill="#d8b878" />
      <ellipse cx="60" cy="34" rx="10" ry="4" fill="#efe3c2" />
      {[34, 42, 50, 58, 66, 74, 82].map((x) => (
        <rect key={x} x={x - 2} y="38" width="4" height="9" fill="#2f6db5" opacity="0.85" />
      ))}
    </g>
  ),
  cos_hat_mongol: () => (
    <g>
      <path d="M38 44 Q38 22 60 22 Q82 22 82 44 Z" fill="#8a5a3b" />
      <rect x="36" y="40" width="48" height="7" rx="3" fill="#6b4329" />
      <circle cx="60" cy="20" r="3.5" fill="#d9372a" />
    </g>
  ),
  cos_hat_tibetan: () => (
    <g>
      <path d="M40 42 Q42 24 60 24 Q78 24 80 42 Z" fill="#e0a43a" />
      <rect x="36" y="38" width="48" height="8" rx="4" fill="#f5f0e6" />
      <path d="M50 30 L60 26 L70 30" fill="none" stroke="#9c2f2f" strokeWidth="2" />
    </g>
  ),
  cos_hat_miao: () => (
    <g fill="#dfe3ea" stroke="#b8bfca" strokeWidth="1">
      <path d="M48 36 Q30 30 26 12 Q38 22 50 28 Z" />
      <path d="M72 36 Q90 30 94 12 Q82 22 70 28 Z" />
      <rect x="44" y="30" width="32" height="8" rx="3" />
      {[48, 54, 60, 66, 72].map((x) => (
        <circle key={x} cx={x} cy="42" r="1.5" />
      ))}
    </g>
  ),
};

const ACCS: Record<string, () => ReactNode> = {
  cos_acc_fan: () => (
    <g transform="translate(88 106)">
      <path d="M0 0 L-14 -16 A21 21 0 0 1 14 -16 Z" fill="#f7e7c6" stroke="#9c2f2f" strokeWidth="1" />
      {[-10, -5, 0, 5, 10].map((x) => (
        <path key={x} d={`M0 0 L${x} -18`} stroke="#c9a46a" strokeWidth="0.8" />
      ))}
    </g>
  ),
  cos_acc_bubbletea: () => (
    <g transform="translate(88 98)">
      <path d="M-7 0 L7 0 L5 18 L-5 18 Z" fill="#e9d2b0" opacity="0.95" />
      {[-3, 0, 3].map((x) => (
        <circle key={x} cx={x} cy="15" r="1.5" fill="#3b2a24" />
      ))}
      <path d="M2 0 L5 -8" stroke="#d9372a" strokeWidth="2" />
    </g>
  ),
  cos_acc_lantern: () => (
    <g transform="translate(90 92)">
      <path d="M0 -10 V-2" stroke="#3b2a24" strokeWidth="1" />
      <ellipse cx="0" cy="6" rx="8" ry="9" fill="#d9372a" />
      <rect x="-5" y="-3" width="10" height="2" fill="#f2c230" />
      <rect x="-5" y="14" width="10" height="2" fill="#f2c230" />
      <path d="M0 16 V22" stroke="#f2c230" strokeWidth="1.5" />
    </g>
  ),
  cos_acc_dimsum: () => (
    <g transform="translate(88 110)">
      <ellipse cx="0" cy="0" rx="13" ry="5" fill="#c9a46a" />
      <rect x="-13" y="0" width="26" height="6" fill="#b08a52" />
      <ellipse cx="0" cy="-2" rx="11" ry="3.5" fill="#efe3c2" />
      {[-5, 0, 5].map((x) => (
        <circle key={x} cx={x} cy="-3" r="2.6" fill="#fbf7f0" stroke="#e6d8bf" strokeWidth="0.6" />
      ))}
    </g>
  ),
  cos_acc_umbrella: () => (
    <g>
      <path d="M88 116 L82 26" stroke="#6b4329" strokeWidth="1.5" />
      <path d="M52 40 Q82 10 114 30 Q82 24 52 40 Z" fill="#d9372a" opacity="0.92" />
      <path d="M58 37 Q82 16 108 30" fill="none" stroke="#f2c230" strokeWidth="1" />
    </g>
  ),
  cos_acc_mask: () => (
    <g transform="translate(90 104)">
      <ellipse cx="0" cy="0" rx="9" ry="11" fill="#d9372a" />
      <path d="M-7 -4 Q-3 -8 -1 -3 Z M7 -4 Q3 -8 1 -3 Z" fill="#1b1b1b" />
      <path d="M-6 4 Q0 9 6 4" fill="none" stroke="#1b1b1b" strokeWidth="1.5" />
      <path d="M0 -11 V-4" stroke="#f2c230" strokeWidth="2" />
    </g>
  ),
};

const BGS: Record<string, () => ReactNode> = {
  base: () => <circle cx="60" cy="74" r="58" fill="#eef3ef" />,
  cos_bg_greatwall: () => (
    <g>
      <rect width="120" height="140" fill="#cfe6f3" />
      <path d="M0 96 Q30 70 60 88 Q90 68 120 84 V140 H0 Z" fill="#8cb87a" />
      <path d="M0 100 L20 92 L40 98 L60 88 L80 94 L100 84 L120 90" fill="none" stroke="#b9a07a" strokeWidth="4" />
      {[10, 30, 50, 70, 90, 110].map((x) => (
        <rect key={x} x={x - 3} y={x % 40 === 10 ? 86 : 82} width="6" height="8" fill="#b9a07a" />
      ))}
    </g>
  ),
  cos_bg_guilin: () => (
    <g>
      <rect width="120" height="140" fill="#dff0ea" />
      <path d="M0 110 Q8 60 18 110 Q28 50 40 110 Q52 70 64 110 Q76 40 90 110 Q102 66 120 110 V140 H0 Z" fill="#6f9f8a" opacity="0.8" />
      <rect y="110" width="120" height="30" fill="#9fcfd0" />
    </g>
  ),
  cos_bg_bund: () => (
    <g>
      <rect width="120" height="140" fill="#1f2a4a" />
      {[8, 26, 44, 92, 110].map((x, i) => (
        <rect key={x} x={x - 6} y={88 - (i % 2) * 14} width="12" height="60" fill="#2f3d66" />
      ))}
      <path d="M70 100 V40" stroke="#c9b6e8" strokeWidth="2" />
      <circle cx="70" cy="80" r="7" fill="#f28ab2" />
      <circle cx="70" cy="56" r="4.5" fill="#f28ab2" />
      {[14, 32, 50, 98, 104].map((x) => (
        <circle key={x} cx={x} cy={30 + (x % 3) * 6} r="0.9" fill="#fbf7f0" />
      ))}
    </g>
  ),
  cos_bg_canton: () => (
    <g>
      <rect width="120" height="140" fill="#3a2f5e" />
      <path d="M88 140 Q82 90 90 40 Q96 90 92 140 Z" fill="#7fd1e8" opacity="0.8" />
      <path d="M90 40 V22" stroke="#7fd1e8" strokeWidth="1.5" />
      <rect y="122" width="120" height="18" fill="#2a2347" />
    </g>
  ),
};

// ── 머리·상의 (기본 제공) ─────────────────────────────
export const HAIR_COLORS: { id: string; label: string; base: string; hi: string; matrix: string | null }[] = [
  { id: "brown", label: "짙은 갈색", base: "#3a2620", hi: "#6b4a3c", matrix: null },
  { id: "black", label: "검정", base: "#1c1818", hi: "#46403e", matrix: "0.42 0 0 0 0  0 0.42 0 0 0  0 0 0.45 0 0  0 0 0 1 0" },
  { id: "chestnut", label: "밤색", base: "#6a3f2a", hi: "#9a6a50", matrix: "1.45 0 0 0 0.02  0 1.12 0 0 0  0 0 0.85 0 0  0 0 0 1 0" },
  { id: "ash", label: "애쉬 브라운", base: "#6e5f58", hi: "#a39389", matrix: "0.5 0.6 0.1 0 0.06  0.45 0.65 0.1 0 0.06  0.45 0.6 0.2 0 0.08  0 0 0 1 0" },
];

export const HAIRSTYLES = AVATAR_ASSETS.hairs.map((h) => ({ id: h.id, label: h.label, gender: (h.gender === "m" ? "male" : "female") as AvatarGender }));
export const TOPS = AVATAR_ASSETS.tops.map((t) => ({ id: t.id, label: t.label, gender: t.gender }));
const DEFAULT_HAIR: Record<AvatarGender, string> = { male: "h04", female: "h12" };

// 예전 SVG 머리(얼굴 크기 44)에 맞춰 그린 모자·소품·중국풍 의상을 새 몸 크기에 맞추는 변환
const HEAD_FIT = "translate(60 16) scale(1.28) translate(-60 -30)";
const TORSO_FIT = "translate(60 102) scale(1.93 1.3) translate(-60 -93)";

export default function ChineseAvatar({
  looks,
  size = 120,
  animated = true,
  title = "내 아바타",
}: {
  looks: AvatarLooks;
  size?: number;
  animated?: boolean;
  title?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const hat = looks.hat ? HATS[looks.hat] : undefined;
  const acc = looks.acc ? ACCS[looks.acc] : undefined;
  const bg = (looks.bg && BGS[looks.bg]) || BGS.base;
  const a = animated ? "" : " cav-still";
  const gender: AvatarGender = looks.gender === "male" ? "male" : "female";
  const g = gender === "male" ? "m" : "f";
  const base = AVATAR_ASSETS.bases[g];
  const hair = AVATAR_ASSETS.hairs.find((h) => h.id === looks.hair && h.gender === g) ?? AVATAR_ASSETS.hairs.find((h) => h.id === DEFAULT_HAIR[gender])!;
  const hb = hair.place![g];
  const top = AVATAR_ASSETS.tops.find((t) => t.id === looks.top && t.place && t.gender === g);
  const color = HAIR_COLORS.find((c) => c.id === looks.hairColor) ?? HAIR_COLORS[0];
  const costume = looks.outfit ? OUTFITS[looks.outfit] : undefined;
  const hairFilter = color.matrix ? `url(#hc-${uid})` : undefined;
  const [ex1, ex2, ey, erx, ery] = base.eyes;
  // 앞머리는 눈썹 위까지만 얼굴 앞에 — 그 아래 옆머리는 얼굴 뒤로
  const FRONT_CUT = ey - ery - 1;
  return (
    <svg viewBox="0 0 120 140" width={size} height={(size * 140) / 120} role="img" aria-label={title} className={`cav${a}`}>
      <defs>
        <clipPath id={`clip-${uid}`}>
          <rect width="120" height="140" rx="22" />
        </clipPath>
        <clipPath id={`front-${uid}`}>
          <rect x="0" y="-20" width="120" height={FRONT_CUT + 20} />
        </clipPath>
        {color.matrix && (
          <filter id={`hc-${uid}`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="matrix" values={color.matrix} />
          </filter>
        )}
      </defs>
      <g clipPath={`url(#clip-${uid})`}>
        {bg()}
        <g className="cav-body">
          {/* 뒷머리 — 머리 그림 전체를 몸 뒤에 */}
          <image href={`/avatar/${hair.id}.webp`} x={hb[0]} y={hb[1]} width={hb[2]} height={hb[3]} filter={hairFilter} />
          <image href={`/avatar/base_${g}.webp`} x={base.place[0]} y={base.place[1]} width={base.place[2]} height={base.place[3]} />
          {costume ? (
            <g transform={TORSO_FIT}>{costume()}</g>
          ) : (
            top && <image href={`/avatar/${top.id}.webp`} x={top.place![g][0]} y={top.place![g][1]} width={top.place![g][2]} height={top.place![g][3]} />
          )}
          {/* 눈 깜빡임 — 눈 위에 잠깐 살색 눈꺼풀 */}
          <g className="cav-blink">
            {[ex1, ex2].map((cx) => (
              <g key={cx}>
                <ellipse cx={cx} cy={ey} rx={erx} ry={ery} fill="#fbdccb" />
                <path d={`M${cx - erx} ${ey + 0.6} Q${cx} ${ey + ery * 0.5} ${cx + erx} ${ey + 0.6}`} fill="none" stroke="#3a2620" strokeWidth="1.1" strokeLinecap="round" />
              </g>
            ))}
          </g>
          {/* 앞머리 — 이마 위쪽만 얼굴 앞에 */}
          <g clipPath={`url(#front-${uid})`}>
            <image href={`/avatar/${hair.id}.webp`} x={hb[0]} y={hb[1]} width={hb[2]} height={hb[3]} filter={hairFilter} />
          </g>
          {hat && (
            <g className="cav-hat">
              <g transform={HEAD_FIT}>{hat()}</g>
            </g>
          )}
          {acc && (
            <g className="cav-acc">
              <g transform={HEAD_FIT}>
                <circle cx="88" cy="114" r="4.6" fill="#fbe0cf" stroke="#d39a84" strokeWidth="0.6" />
                {acc()}
              </g>
            </g>
          )}
        </g>
      </g>
    </svg>
  );
}
