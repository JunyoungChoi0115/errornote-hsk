// 중국풍 꾸미기 아바타 — 뽑기로 모은 옷·머리·소품·배경을 겹쳐 그린다(SVG, 직접 그린 원본 도안).
// 움직임은 CSS 키프레임(globals.css 의 .cav-*)뿐이라 JS·네트워크 비용이 없다: 숨쉬기·눈 깜빡임·모자 살랑·소품 들썩.
// prefers-reduced-motion 이면 멈춘다.
import type { ReactNode } from "react";

export type AvatarSlot = "hat" | "outfit" | "acc" | "bg";
export type AvatarGender = "female" | "male";
export type AvatarLooks = Partial<Record<AvatarSlot, string | null>> & {
  gender?: AvatarGender | null;
  /** 머리 모양(HAIRSTYLES id) — 뽑기 없이 누구나 고를 수 있다 */
  hair?: string | null;
  /** 머리 색(HAIR_COLORS id) */
  hairColor?: string | null;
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

// ── 머리 모양 (기본 제공, 색 바꾸기 가능) ─────────────────────────────
export const HAIR_COLORS: { id: string; label: string; base: string; hi: string }[] = [
  { id: "brown", label: "짙은 갈색", base: "#3a2620", hi: "#6b4a3c" },
  { id: "black", label: "검정", base: "#1c1818", hi: "#46403e" },
  { id: "chestnut", label: "밤색", base: "#6a3f2a", hi: "#9a6a50" },
  { id: "ash", label: "애쉬 브라운", base: "#6e5f58", hi: "#a39389" },
];

type HairParts = { back?: ReactNode; locks?: ReactNode; front: ReactNode };
export const HAIRSTYLES: { id: string; label: string; gender: AvatarGender }[] = [
  { id: "m_layer", label: "층진 짧은 머리", gender: "male" },
  { id: "m_side", label: "옆 가르마", gender: "male" },
  { id: "m_curly", label: "펌 머리", gender: "male" },
  { id: "m_buzz", label: "짧은 스포츠", gender: "male" },
  { id: "f_wave", label: "앞머리 긴 웨이브", gender: "female" },
  { id: "f_straight", label: "긴 생머리", gender: "female" },
  { id: "f_bob", label: "단발 보브", gender: "female" },
  { id: "f_pony", label: "포니테일", gender: "female" },
];

const BANGS =
  "M37 56 Q35 28 60 26 Q85 28 83 56 Q81 50 77 46 Q75 51 71 50.5 Q69 46 65 45.5 Q62 51 58 50.5 Q56 46 52 46 Q49 51 45.5 50.5 Q43.5 47 41.5 49 Q39 52 37 56 Z";

function hairParts(id: string, c: string, hi: string): HairParts {
  const shine = (d: string) => <path d={d} fill="none" stroke={hi} strokeWidth="1.6" strokeLinecap="round" opacity="0.9" />;
  switch (id) {
    case "m_side":
      return {
        front: (
          <g fill={c}>
            <path d="M37 54 Q35 27 58 24 Q81 23 83 48 Q77 37 64 36 Q53 37 47 43 Q42 46 37 54 Z" />
            <path d="M37 54 L39 62 L42 50 Z M83 50 L81 62 L78 50 Z" />
            {shine("M48 30 Q58 26 70 29")}
          </g>
        ),
      };
    case "m_curly":
      return {
        front: (
          <g fill={c}>
            <path d="M37 54 Q34 32 60 26 Q86 32 83 54 Q80 44 76 41 L44 41 Q40 45 37 54 Z" />
            {[40, 47, 54, 61, 68, 75, 80].map((x, i) => (
              <circle key={x} cx={x} cy={i % 2 ? 30 : 36} r="6" />
            ))}
            {[44, 52, 60, 68, 76].map((x) => (
              <circle key={x} cx={x} cy="41" r="4.2" />
            ))}
            {shine("M50 27 Q57 24 64 26")}
          </g>
        ),
      };
    case "m_buzz":
      return {
        front: (
          <g fill={c}>
            <path d="M39 48 Q39 28 60 27 Q81 28 81 48 Q76 38 60 37 Q44 38 39 48 Z" />
            {shine("M50 31 Q58 29 66 31")}
          </g>
        ),
      };
    case "f_straight":
      return {
        back: <path d="M34 50 Q30 22 60 21 Q90 22 86 50 L91 124 Q84 129 79 120 L78 66 Q60 54 42 66 L41 120 Q36 129 29 124 Z" fill={c} />,
        locks: (
          <g fill={c} className="cav-locks">
            <path d="M39 54 Q33 84 35 120 Q38 125 42 118 Q40 84 43 60 Z" />
            <path d="M81 54 Q87 84 85 120 Q82 125 78 118 Q80 84 77 60 Z" />
          </g>
        ),
        front: (
          <g fill={c}>
            <path d="M38 56 Q37 28 60 27 Q83 28 82 56 Q78 38 62 33 L60 31 L58 33 Q43 38 38 56 Z" />
            {shine("M46 33 Q52 29 58 30")}
          </g>
        ),
      };
    case "f_bob":
      return {
        back: <path d="M35 52 Q32 25 60 24 Q88 25 85 52 L87 84 Q81 89 77 82 L76 62 Q60 52 44 62 L43 82 Q39 89 33 84 Z" fill={c} />,
        front: (
          <g fill={c}>
            <path d={BANGS} />
            <path d="M38 54 Q35 70 38 84 L44 82 Q41 70 42 58 Z M82 54 Q85 70 82 84 L76 82 Q79 70 78 58 Z" />
            {shine("M48 31 Q56 28 64 30")}
          </g>
        ),
      };
    case "f_pony":
      return {
        back: (
          <g fill={c}>
            <path d="M36 52 Q33 25 60 24 Q87 25 84 52 Z" />
            <path className="cav-locks" d="M80 30 Q100 36 96 66 Q93 84 100 98 Q86 96 86 78 Q88 54 76 40 Z" />
          </g>
        ),
        front: (
          <g fill={c}>
            <path d="M38 54 Q36 28 62 27 Q84 29 82 52 Q78 40 70 37 Q60 44 48 43 Q42 46 38 54 Z" />
            <circle cx="81" cy="33" r="3" fill="#d9372a" />
            {shine("M48 31 Q57 28 66 30")}
          </g>
        ),
      };
    case "f_wave":
      return {
        back: (
          <path
            d="M34 50 Q30 22 60 21 Q90 22 86 50 Q92 76 94 98 Q97 116 90 126 Q84 118 80 104 L79 66 Q60 54 41 66 L40 104 Q36 118 30 126 Q23 116 26 98 Q28 76 34 50 Z"
            fill={c}
          />
        ),
        locks: (
          <g fill={c} className="cav-locks">
            <path d="M39 50 Q30 66 34 82 Q38 94 31 106 Q27 118 34 128 Q24 126 24 112 Q25 100 28 90 Q24 72 32 56 Z" />
            <path d="M41 58 Q37 74 41 88 Q44 100 39 114 Q47 106 47 92 Q45 76 44 62 Z" />
            <path d="M81 50 Q90 66 86 82 Q82 94 89 106 Q93 118 86 128 Q96 126 96 112 Q95 100 92 90 Q96 72 88 56 Z" />
            <path d="M79 58 Q83 74 79 88 Q76 100 81 114 Q73 106 73 92 Q75 76 76 62 Z" />
          </g>
        ),
        front: (
          <g fill={c}>
            <path d={BANGS} />
            {shine("M47 31 Q55 28 63 29")}
          </g>
        ),
      };
    case "m_layer":
    default:
      return {
        front: (
          <g fill={c}>
            <path d="M36 56 Q32 28 52 22 Q62 18 74 22 Q90 30 84 56 Q82 46 78 42 L42 42 Q38 48 36 56 Z" />
            <path d="M38 52 Q37 33 50 26 Q62 20 76 26 Q85 33 82 52 Q80 44 75 40 Q74 46 69 47 Q68 41 64 39 Q62 46 57 47 Q56 41 52 41 Q49 46 45 45 Q42 44 40 47 Z" />
            <path d="M58 22 Q63 15 69 19 Q64 19 63 23 Z" />
            <path d="M38 50 L39 60 L42 51 Z M82 50 L81 60 L78 51 Z" />
            {shine("M50 29 Q58 25 66 27")}
          </g>
        ),
      };
  }
}

/** 기본 상의 — 파란 라운드넥 티셔츠 */
function BaseTee() {
  return (
    <g>
      <path d="M17 141 Q17 108 36 99 Q46 94 53 92 Q60 97 67 92 Q74 94 84 99 Q103 108 103 141 Z" fill="#2f62a6" />
      <path d="M17 141 Q17 108 36 99 L40 141 Z M103 141 Q103 108 84 99 L80 141 Z" fill="#2a5794" />
      <path d="M36 101 Q33 118 34 141 M84 101 Q87 118 86 141" fill="none" stroke="#244d85" strokeWidth="1" />
      <path d="M51.5 92.5 Q60 100 68.5 92.5" fill="none" stroke="#244d85" strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}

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
  const hat = looks.hat ? HATS[looks.hat] : undefined;
  const acc = looks.acc ? ACCS[looks.acc] : undefined;
  const bg = (looks.bg && BGS[looks.bg]) || BGS.base;
  const a = animated ? "" : " cav-still";
  const female = (looks.gender ?? "female") === "female";
  const color = HAIR_COLORS.find((h) => h.id === looks.hairColor) ?? HAIR_COLORS[0];
  const hairId = looks.hair && HAIRSTYLES.some((h) => h.id === looks.hair) ? looks.hair : female ? "f_wave" : "m_layer";
  const hair = hairParts(hairId, color.base, color.hi);
  const costume = looks.outfit ? OUTFITS[looks.outfit] : undefined;
  return (
    <svg viewBox="0 0 120 140" width={size} height={(size * 140) / 120} role="img" aria-label={title} className={`cav${a}`}>
      <defs>
        <clipPath id="cav-clip">
          <rect width="120" height="140" rx="22" />
        </clipPath>
      </defs>
      <g clipPath="url(#cav-clip)">
        {bg()}
        <g className="cav-body">
          {hair.back}
          {/* 목 */}
          <path d="M53 70 L53 90 Q60 95 67 90 L67 70 Z" fill={SKIN_SHADE} />
          {/* 옷: 기본 티셔츠, 의상은 어깨 폭에 맞춰 넓혀 그린다 */}
          {costume ? <g transform="translate(60 0) scale(1.55 1) translate(-60 0)">{costume()}</g> : <BaseTee />}
          {hair.locks}
          {/* 귀 */}
          {[39, 81].map((x) => (
            <g key={x}>
              <ellipse cx={x} cy="57" rx="3.6" ry="5.2" fill={SKIN} stroke={LINE} strokeWidth="0.7" />
              <path d={x < 60 ? `M${x + 0.6} 54 Q${x - 1.6} 57 ${x + 0.6} 60` : `M${x - 0.6} 54 Q${x + 1.6} 57 ${x - 0.6} 60`} fill="none" stroke={LINE} strokeWidth="0.7" />
            </g>
          ))}
          {/* 얼굴 */}
          <path
            d="M39 50 Q39 30 60 30 Q81 30 81 50 Q81 66 72 75 Q66 80.5 60 80.5 Q54 80.5 48 75 Q39 66 39 50 Z"
            fill={SKIN}
            stroke={LINE}
            strokeWidth="0.8"
          />
          {/* 눈썹 */}
          {female ? (
            <path d="M45.5 49.5 Q50.5 47.3 55.5 48.6 M64.5 48.6 Q69.5 47.3 74.5 49.5" fill="none" stroke={color.base} strokeWidth="1.3" strokeLinecap="round" />
          ) : (
            <path d="M44.5 49.5 Q50 46 56 47.8 M64 47.8 Q70 46 75.5 49.5" fill="none" stroke={color.base} strokeWidth="2.4" strokeLinecap="round" />
          )}
          {/* 눈 */}
          <g className="cav-eyes">
            {[51, 69].map((cx, k) => (
              <g key={cx}>
                <ellipse cx={cx} cy="58" rx="4.3" ry="4.9" fill="#4a2c22" />
                <ellipse cx={cx} cy="59.2" rx="3.1" ry="3.4" fill="#7c4b35" />
                <ellipse cx={cx} cy="58.6" rx="1.7" ry="2" fill="#24140f" />
                <circle cx={cx - 1.6} cy="56.2" r="1.5" fill="#fff" />
                <circle cx={cx + 1.7} cy="60.6" r="0.7" fill="#fff" opacity="0.85" />
                <path d={`M${cx - 5.3} 55.2 Q${cx} 50.6 ${cx + 5.3} 55.2`} fill="none" stroke="#2b1a16" strokeWidth={female ? 2 : 1.7} strokeLinecap="round" />
                {female && (
                  <path
                    d={k === 0 ? `M${cx - 5.1} 55.4 l-1.8 -1.3 M${cx - 4} 53.6 l-1.4 -1.6` : `M${cx + 5.1} 55.4 l1.8 -1.3 M${cx + 4} 53.6 l1.4 -1.6`}
                    stroke="#2b1a16"
                    strokeWidth="1"
                    strokeLinecap="round"
                  />
                )}
                <path d={`M${cx - 3} 63.4 Q${cx} 64.4 ${cx + 3} 63.4`} fill="none" stroke="#c98c78" strokeWidth="0.6" />
              </g>
            ))}
          </g>
          {/* 코·볼·입 */}
          <circle cx="60.3" cy="64.6" r="0.75" fill="#d99a86" />
          <ellipse cx="45.5" cy="67" rx="4.2" ry="2.4" fill="#f5a7a1" opacity="0.5" />
          <ellipse cx="74.5" cy="67" rx="4.2" ry="2.4" fill="#f5a7a1" opacity="0.5" />
          <path d="M56 70.2 Q60 73.4 64 70.2" fill="none" stroke="#b35a4b" strokeWidth="1.3" strokeLinecap="round" />
          {hair.front}
          {hat && <g className="cav-hat">{hat()}</g>}
          {acc && (
            <g className="cav-acc">
              <circle cx="88" cy="114" r="4.6" fill={SKIN} stroke={LINE} strokeWidth="0.6" />
              {acc()}
            </g>
          )}
        </g>
      </g>
    </svg>
  );
}
