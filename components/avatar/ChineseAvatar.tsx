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
  cos_outfit_xiaofu: "중국 중고등학생의 상징, 파랑·흰색 운동복 교복(校服). 베이징 학교 앞에서 흔히 봐요.",
  cos_outfit_harbin: "겨울이면 영하 30도까지 내려가는 하얼빈의 필수품, 롱패딩(羽绒服).",
  cos_outfit_chengdu: "판다의 고향 청두. 판다 기지 앞 기념품 가게의 판다 후드티.",
  cos_hat_harbin: "동북 지방의 귀달이 털모자(雷锋帽). 귀까지 덮어 칼바람을 막아요.",
  cos_hat_chengdu: "청두 판다 기지에서 인기 많은 판다 귀 머리띠.",
  cos_hat_xian: "시안 대당불야성(大唐不夜城) 거리의 당나라풍 꽃 장식.",
  cos_acc_tanghulu: "베이징 골목 간식 탕후루(冰糖葫芦). 산사 열매에 설탕 옷을 입혀요.",
  cos_acc_coffee: "카페 수가 세계에서 가장 많은 도시로 꼽히는 상하이의 테이크아웃 커피.",
  cos_acc_hotpot: "충칭 훠궈(火锅). 반은 맵게(红汤), 반은 맑게(清汤) 끓이는 원앙솥.",
  cos_acc_roujiamo: "시안의 '중국식 햄버거' 러우자모(肉夹馍).",
  cos_acc_longjing: "항저우 시후(西湖) 룽징차(龙井茶). 유리컵에 잎이 서는 모습을 즐겨요.",
  cos_acc_phone: "IT 도시 선전 — 현금 대신 휴대폰 QR코드로 결제해요(扫码支付).",
  cos_acc_eggtart: "마카오의 포르투갈식 에그타르트(葡式蛋挞).",
  cos_bg_chongqing: "충칭 훙야둥(洪崖洞)의 층층이 불 켜진 야경.",
  cos_bg_harbin: "하얼빈 빙설대세계(冰雪大世界)의 얼음 성.",
  cos_outfit_shanghai: "와이탄 산책길에 어울리는 상하이식(海派) 트렌치코트.",
  cos_outfit_hongkong: "90년대 홍콩 영화 속 '港风' 패션. 큰 깃과 과감한 무늬가 특징.",
  cos_outfit_qingdao: "바닷가 도시 칭다오의 파랑·흰 줄무늬 해혼삼(海魂衫).",
  cos_outfit_suzhou: "정원과 비단의 도시 쑤저우, 손으로 수놓은 쑤저우 자수(苏绣).",
  cos_hat_beret: "옛 상하이 조계지 거리를 걷던 멋쟁이들의 베레모.",
  cos_hat_qingdao: "칭다오 바닷가에 어울리는 흰 선원 모자.",
  cos_acc_reganmian: "우한의 아침 국수 러간몐(热干面). 깨장에 비벼 먹어요.",
  cos_acc_boluobao: "홍콩 차찬텡의 보로바오(菠萝包). 버터를 끼우면 '보로야우(菠萝油)'.",
  cos_acc_mahua: "톈진 명물 꽈배기 과자 마화(麻花).",
  cos_acc_whiterabbit: "상하이에서 태어난 우유사탕 다바이투(大白兔奶糖).",
  cos_acc_madier: "한겨울에도 줄 서서 먹는 하얼빈 중앙대가의 마뎨얼 아이스바.",
};

const SKIN = "#fbe0cf";
const SKIN_SHADE = "#f2c6ae";
const LINE = "#d39a84";
const HAIR = "#2b2421";
const HAIR_HI = "#5a4038";
// ── 뽑기 의상 — 새 몸(레이어 그림)의 목·어깨선에 맞춰 남녀 따로 그린다 ──
type G = "m" | "f";
const GEO: Record<G, { body: string; collar: string; collarFold: string; cx: number; cb: number; slant: string; seamL: string; seamR: string; sleeveL: string; sleeveR: string }> = {
  m: {
    body: "M8.5 141 C9.5 123 12.5 111 22 105.5 C30 100.5 40 97.5 48.6 96 Q59.8 100 71 96 C79.6 97.5 89.6 100.5 97.6 105.5 C107 111 110 123 111 141 Z",
    collar: "M48.4 98.6 L48.9 90.4 Q59.8 93.6 70.7 90.4 L71.2 98.6 Q59.8 102.2 48.4 98.6 Z",
    collarFold: "M48.6 94.6 Q59.8 98 71 94.6",
    cx: 59.8,
    cb: 101.2,
    slant: "M62.5 101 Q72 103 77 109 Q79.5 113 80 118",
    seamL: "M25 105 Q28.5 121 26.5 141",
    seamR: "M94.6 105 Q91.2 121 93.2 141",
    sleeveL: "M8.5 141 C9.5 123 12.5 111 22 105.5 L25 105 Q28.5 121 26.5 141 Z",
    sleeveR: "M111 141 C110 123 107 111 97.6 105.5 L94.6 105 Q91.2 121 93.2 141 Z",
  },
  f: {
    body: "M8.5 141 C9.5 125 12.5 114 20.5 108.6 C28.5 103.6 40 100.6 50 99.2 Q59.3 103.4 68.6 99.2 C78.6 100.6 90 103.6 98 108.6 C106 114 109 125 110.5 141 Z",
    collar: "M49.6 101.4 L50.1 92.2 Q59.3 95.4 68.5 92.2 L69 101.4 Q59.3 105 49.6 101.4 Z",
    collarFold: "M49.8 96.8 Q59.3 100.2 68.8 96.8",
    cx: 59.3,
    cb: 104,
    slant: "M62 103.6 Q70.5 105.6 75.5 111.6 Q78 115.6 78.5 121",
    seamL: "M25.5 108.6 Q28.8 124 27 141",
    seamR: "M93.2 108.6 Q89.8 124 91.6 141",
    sleeveL: "M8.5 141 C9.5 125 12.5 114 20.5 108.6 L25.5 108.6 Q28.8 124 27 141 Z",
    sleeveR: "M110.5 141 C109 125 106 114 98 108.6 L93.2 108.6 Q89.8 124 91.6 141 Z",
  },
};

/** 몸판 + 소매 그늘 + 바깥선 */
function Robe({ g, fill, line, collar, collarLine, children }: { g: G; fill: string; line: string; collar?: string | null; collarLine?: string; children?: ReactNode }) {
  const o = GEO[g];
  return (
    <g strokeLinejoin="round">
      <path d={o.body} fill={fill} stroke={line} strokeWidth="0.9" />
      <path d={o.sleeveL} fill="#000" opacity="0.07" />
      <path d={o.sleeveR} fill="#000" opacity="0.1" />
      <path d={o.seamL} fill="none" stroke={line} strokeWidth="0.7" opacity="0.7" />
      <path d={o.seamR} fill="none" stroke={line} strokeWidth="0.7" opacity="0.7" />
      {children}
      {collar !== null && (
        <g>
          <path d={o.collar} fill={collar ?? fill} stroke={collarLine ?? line} strokeWidth="0.8" />
          <path d={o.collarFold} fill="none" stroke={collarLine ?? line} strokeWidth="0.5" opacity="0.6" />
          {/* 목 아래 그늘 */}
          <path d={`M${o.cx - 9} ${o.cb - 0.6} Q${o.cx} ${o.cb + 3.4} ${o.cx + 9} ${o.cb - 0.6}`} fill="none" stroke="#000" strokeWidth="1.6" opacity="0.12" />
        </g>
      )}
    </g>
  );
}

/** 매듭단추(盘扣) — 가로 고리 */
function Knot({ x, y, c, w = 7 }: { x: number; y: number; c: string; w?: number }) {
  return (
    <g stroke={c} strokeWidth="1.3" strokeLinecap="round" fill="none">
      <path d={`M${x - w / 2} ${y} H${x + w / 2}`} />
      <circle cx={x - w / 2} cy={y} r="1.2" fill={c} stroke="none" />
      <circle cx={x + w / 2} cy={y} r="1.2" fill={c} stroke="none" />
    </g>
  );
}
/** 꽃무늬 한 송이 */
function Flower({ x, y, c, r = 2.4 }: { x: number; y: number; c: string; r?: number }) {
  return (
    <g fill={c}>
      {[0, 72, 144, 216, 288].map((a) => (
        <circle key={a} cx={x + Math.cos((a * Math.PI) / 180) * r * 0.8} cy={y + Math.sin((a * Math.PI) / 180) * r * 0.8} r={r * 0.62} />
      ))}
      <circle cx={x} cy={y} r={r * 0.4} fill="#fff6d8" />
    </g>
  );
}
/** 대각선 여밈(大襟)을 따라 놓을 매듭 자리 */
const SLANT_KNOTS: Record<G, [number, number][]> = {
  m: [[66, 102.4], [74, 106], [79, 114]],
  f: [[65.5, 105], [73, 108.6], [77.5, 116]],
};

const OUTFITS: Record<string, (g: G) => ReactNode> = {
  // 상하이 — 와이탄을 걷는 '海派' 트렌치코트. 남: 일자 / 여: 허리띠
  cos_outfit_shanghai: (g) => {
    const o = GEO[g];
    const lap = g === "m" ? "M48.6 96 L44 104 L52 112 L59.8 124 L67.6 112 L75.6 104 L71 96 Q59.8 101 48.6 96 Z" : "M50 99.2 L46 107 L53 114 L59.3 126 L65.6 114 L72.6 107 L68.6 99.2 Q59.3 104 50 99.2 Z";
    return (
      <Robe g={g} fill="#c9a87a" line="#7d6440" collar={null}>
        <path d={g === "m" ? "M48.6 96 Q59.8 104 71 96 L67 103 L59.8 124 L52.6 103 Z" : "M50 99.2 Q59.3 106 68.6 99.2 L65 106 L59.3 126 L53.6 106 Z"} fill="#f7f5f0" />
        <path d={lap} fill="none" stroke="#7d6440" strokeWidth="0.9" />
        <path d={g === "m" ? "M44 104 L52 112 L48 114 Z M75.6 104 L67.6 112 L71.6 114 Z" : "M46 107 L53 114 L49 116 Z M72.6 107 L65.6 114 L69.6 116 Z"} fill="#b8966a" />
        {[0, 1].map((r) =>
          [-1, 1].map((d) => <circle key={`${r}${d}`} cx={o.cx + d * 6} cy={128 + r * 7} r="1.3" fill="#5a452b" />),
        )}
        <path d={`M${o.cx} 124 V141`} stroke="#7d6440" strokeWidth="0.8" />
        {g === "f" && (
          <>
            <rect x="20" y="132" width="80" height="4" fill="#b8966a" stroke="#7d6440" strokeWidth="0.5" />
            <rect x="56" y="131" width="6.6" height="6" rx="1" fill="none" stroke="#5a452b" strokeWidth="1" />
          </>
        )}
        <path d="M22 106 L30 109 M98 106 L90 109" stroke="#7d6440" strokeWidth="0.8" />
      </Robe>
    );
  },
  // 홍콩 — 90년대 港风. 남: 무늬 오버셔츠 + 흰 티 / 여: 큰 깃 물방울 블라우스
  cos_outfit_hongkong: (g) =>
    g === "m" ? (
      <Robe g="m" fill="#1f3b5c" line="#0f2036" collar={null}>
        <path d="M48.6 96 Q59.8 101 71 96 L67 104 L59.8 141 L52.6 104 Z" fill="#f7f5f0" />
        <path d="M48.6 96 L42 106 L52 108 L56 141 M71 96 L77.6 106 L67.6 108 L63.6 141" fill="#1f3b5c" stroke="#0f2036" strokeWidth="0.8" />
        {[
          [30, 114],
          [40, 130],
          [80, 120],
          [88, 134],
          [22, 128],
          [96, 112],
        ].map(([x, y]) => (
          <g key={`${x}${y}`}>
            <path d={`M${x} ${y} q3 -5 6 0 q-3 3 -6 0`} fill="#e86a5a" />
            <path d={`M${x + 3} ${y} q-1 4 2 6`} stroke="#5fb08a" strokeWidth="1" fill="none" />
          </g>
        ))}
      </Robe>
    ) : (
      <Robe g="f" fill="#c8323c" line="#7d1d25" collar={null}>
        {[
          [30, 116],
          [42, 126],
          [36, 136],
          [78, 118],
          [88, 128],
          [70, 134],
          [56, 132],
          [20, 126],
          [98, 120],
        ].map(([x, y]) => (
          <circle key={`${x}${y}`} cx={x} cy={y} r="1.7" fill="#fbf7f0" />
        ))}
        <path d="M50 99.2 Q44 104 38 112 Q48 114 56 108 L59.3 104 L62.6 108 Q70.6 114 80.6 112 Q74.6 104 68.6 99.2 Q59.3 103 50 99.2 Z" fill="#fbf7f0" stroke="#c9c2b6" strokeWidth="0.7" />
        <path d="M56 108 L59.3 104 L62.6 108 L59.3 112 Z" fill="#1b1b1b" />
        <path d="M57 112 L54 120 M61.6 112 L64.6 120" stroke="#1b1b1b" strokeWidth="1.4" strokeLinecap="round" />
      </Robe>
    ),
  // 칭다오 — 바닷가 도시의 파랑·흰 줄무늬 해혼삼(海魂衫)
  cos_outfit_qingdao: (g) => (
    <Robe g={g} fill="#fbfbf8" line="#8b97b0" collar={null}>
      {/* 같은 모양이라 id가 겹쳐도 결과가 같다 */}
      <clipPath id={`cav-qd-${g}`}>
        <path d={GEO[g].body} />
      </clipPath>
      <g clipPath={`url(#cav-qd-${g})`}>
        {Array.from({ length: 9 }, (_, i) => 104 + i * 4.4).map((y) => (
          <path key={y} d={`M8 ${y} Q60 ${y + 3} 112 ${y}`} stroke="#23408e" strokeWidth="1.9" fill="none" />
        ))}
      </g>
      <path d={GEO[g].body} fill="none" stroke="#8b97b0" strokeWidth="0.9" />
      <path d={g === "m" ? "M48.6 96 Q59.8 103 71 96" : "M50 99.2 Q59.3 106 68.6 99.2"} fill="none" stroke="#23408e" strokeWidth="1.6" />
      {g === "f" && (
        <g>
          <path d="M52 102 Q59.3 108 66.6 102 L63 110 L59.3 108 L55.6 110 Z" fill="#d9372a" />
          <path d="M57.6 108 L55 117 M61 108 L63.6 117" stroke="#d9372a" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )}
    </Robe>
  ),
  // 쑤저우 — 정원과 비단의 도시, 쑤저우 자수(苏绣). 남: 대나무 수 / 여: 대각선 여밈 + 꽃가지 수
  cos_outfit_suzhou: (g) =>
    g === "m" ? (
      <Robe g="m" fill="#dfe3df" line="#8a958c" collar="#cfd5cf">
        <path d="M59.8 101 V141" stroke="#8a958c" strokeWidth="0.9" />
        {[108, 116, 124, 132].map((y) => (
          <Knot key={y} x={59.8} y={y} c="#5e7a62" w={5} />
        ))}
        <g stroke="#5e8f5a" strokeWidth="1.1" fill="none">
          <path d="M74 140 V112 M74 126 l6 -5 M74 118 l-5 -4" />
        </g>
        {[
          [80, 120, 30],
          [69, 113, -30],
          [79, 112, 40],
        ].map(([x, y, r]) => (
          <ellipse key={`${x}${y}`} cx={x} cy={y} rx="1.2" ry="3.4" fill="#6aa84f" transform={`rotate(${r} ${x} ${y})`} />
        ))}
      </Robe>
    ) : (
      <Robe g="f" fill="#cfe5d8" line="#7fa391" collar="#bfd9ca">
        <path d={GEO.f.slant} fill="none" stroke="#7fa391" strokeWidth="1.1" />
        {SLANT_KNOTS.f.map(([x, y]) => (
          <Knot key={x} x={x} y={y} c="#c27a8f" w={5} />
        ))}
        <path d="M30 136 Q36 124 46 118 Q52 116 54 112 M40 126 q-4 -2 -6 -6" stroke="#7a5a3a" strokeWidth="1" fill="none" />
        <Flower x={46} y={118} c="#f2a7c3" r={2.6} />
        <Flower x={36} y={127} c="#f6c1cf" r={2.2} />
        <Flower x={54} y={112} c="#f2a7c3" r={1.8} />
        <path d="M44 132 q3 -3 6 -1" stroke="#6fae8a" strokeWidth="1" fill="none" />
      </Robe>
    ),
  // 베이징 — 중국 학생 하면 떠오르는 파랑·흰색 교복 운동복(校服)
  cos_outfit_xiaofu: (g) => (
    <Robe g={g} fill="#f6f7fb" line="#9aa6bf" collar="#2f5fb3" collarLine="#1d3f80">
      <path d={GEO[g].sleeveL} fill="#2f5fb3" />
      <path d={GEO[g].sleeveR} fill="#2f5fb3" />
      <path d={g === "m" ? "M25 105 Q28.5 121 26.5 141 M94.6 105 Q91.2 121 93.2 141" : "M25.5 108.6 Q28.8 124 27 141 M93.2 108.6 Q89.8 124 91.6 141"} stroke="#fff" strokeWidth="1.6" fill="none" />
      <path d={`M${GEO[g].cx} ${GEO[g].cb - 1} V141`} stroke="#9aa6bf" strokeWidth="1.2" />
      <rect x={GEO[g].cx - 1.2} y={GEO[g].cb + 1} width="2.4" height="4" rx="0.8" fill="#c9cfdc" />
      <text x={GEO[g].cx + 9} y="117" fontSize="4.4" fontWeight="700" fill="#2f5fb3" fontFamily="sans-serif">
        校
      </text>
    </Robe>
  ),
  // 하얼빈 — 영하 30도를 버티는 빵빵한 롱패딩(羽绒服)
  cos_outfit_harbin: (g) => (
    <Robe g={g} fill={g === "m" ? "#c8322b" : "#f4f1ec"} line={g === "m" ? "#7d1d17" : "#b9b1a5"} collar={g === "m" ? "#a82720" : "#e9e3da"} collarLine={g === "m" ? "#7d1d17" : "#b9b1a5"}>
      <clipPath id={`cav-hb-${g}`}>
        <path d={GEO[g].body} />
      </clipPath>
      <g clipPath={`url(#cav-hb-${g})`}>
        {[110, 119, 128, 137].map((y) => (
          <path key={y} d={`M8 ${y + 1} Q60 ${y + 5} 112 ${y + 1}`} fill="none" stroke={g === "m" ? "#8f231d" : "#cfc7bb"} strokeWidth="1.1" />
        ))}
        {[106, 115, 124, 133].map((y) => (
          <path key={y} d={`M8 ${y + 2} Q60 ${y + 5} 112 ${y + 2}`} fill="none" stroke="#fff" strokeWidth="1.4" opacity="0.25" />
        ))}
      </g>
      <path d={`M${GEO[g].cx} ${GEO[g].cb - 1} V141`} stroke={g === "m" ? "#7d1d17" : "#b9b1a5"} strokeWidth="1.2" />
      {/* 털 달린 후드 테두리 */}
      <path d={g === "m" ? "M44 101 Q40 93 46 89 M76 101 Q80 93 74 89" : "M45 104 Q41 96 47 91 M73.6 104 Q77.6 96 71.6 91"} stroke="#e9dccb" strokeWidth="4.5" strokeLinecap="round" fill="none" />
    </Robe>
  ),
  // 청두 — 판다의 도시, 판다 후드티
  cos_outfit_chengdu: (g) => (
    <Robe g={g} fill={g === "m" ? "#f7f7f5" : "#fdf3f5"} line="#a9a9a3" collar={null}>
      <path d={GEO[g].sleeveL} fill="#26262a" />
      <path d={GEO[g].sleeveR} fill="#26262a" />
      <path d={g === "m" ? "M48.6 96 Q59.8 103 71 96" : "M50 99.2 Q59.3 106 68.6 99.2"} fill="none" stroke="#a9a9a3" strokeWidth="1" />
      <path d={`M${GEO[g].cx - 4} ${GEO[g].cb + 1} v10 M${GEO[g].cx + 4} ${GEO[g].cb + 1} v10`} stroke="#a9a9a3" strokeWidth="0.9" strokeLinecap="round" />
      {/* 가슴의 판다 얼굴 */}
      <g transform={`translate(${GEO[g].cx} 126)`}>
        <circle cx="-6" cy="-6" r="3.2" fill="#26262a" />
        <circle cx="6" cy="-6" r="3.2" fill="#26262a" />
        <circle r="8" fill="#fff" stroke="#26262a" strokeWidth="0.8" />
        <ellipse cx="-3.2" cy="-0.6" rx="2" ry="2.6" fill="#26262a" transform="rotate(-20 -3.2 -0.6)" />
        <ellipse cx="3.2" cy="-0.6" rx="2" ry="2.6" fill="#26262a" transform="rotate(20 3.2 -0.6)" />
        <ellipse cy="3" rx="1.4" ry="1" fill="#26262a" />
      </g>
      <path d="M12 135 H108" stroke="#26262a" strokeWidth="2" opacity="0.85" />
    </Robe>
  ),
  // 당장(唐装) — 남: 가운데 여밈 + 금색 매듭 / 여: 대각선 여밈 + 꽃무늬
  cos_outfit_tangzhuang: (g) =>
    g === "m" ? (
      <Robe g="m" fill="#b8322a" line="#7d1d17" collar="#a02a22">
        <path d="M59.8 101 V141" stroke="#7d1d17" strokeWidth="0.9" />
        {[108, 116, 124, 132].map((y) => (
          <Knot key={y} x={59.8} y={y} c="#f0c04a" />
        ))}
        <path d="M33 128 Q40 125 47 128 M73 128 Q80 125 87 128" stroke="#d9564b" strokeWidth="1" fill="none" opacity="0.7" />
      </Robe>
    ) : (
      <Robe g="f" fill="#d24a5c" line="#8f2534" collar="#bb3a4b">
        <path d={GEO.f.slant} fill="none" stroke="#f0c04a" strokeWidth="1.4" />
        {SLANT_KNOTS.f.map(([x, y]) => (
          <Knot key={x} x={x} y={y} c="#f6d77a" w={5} />
        ))}
        <Flower x={40} y={121} c="#f6b1bf" />
        <Flower x={50} y={133} c="#f6b1bf" r={2} />
        <Flower x={72} y={131} c="#f6b1bf" />
        <path d="M49.6 101.4 Q59.3 105 69 101.4" stroke="#f0c04a" strokeWidth="1" fill="none" />
      </Robe>
    ),
  // 중산복(中山装) — 남: 접은 깃·단추 5개·주머니 4개 / 여: 허리띠 있는 레닌복
  cos_outfit_zhongshan: (g) =>
    g === "m" ? (
      <Robe g="m" fill="#4b5b62" line="#2c373c" collar={null}>
        <path d="M48.4 96 L59.8 108 L71.2 96 L71 91 Q59.8 95 48.6 91 Z" fill="#3e4c52" stroke="#2c373c" strokeWidth="0.8" />
        <path d="M48.4 96 L54 104 L59.8 108 M71.2 96 L65.6 104 L59.8 108" stroke="#2c373c" strokeWidth="0.8" fill="none" />
        <path d="M59.8 108 V141" stroke="#2c373c" strokeWidth="0.9" />
        {[113, 120, 127, 134].map((y) => (
          <circle key={y} cx="61.6" cy={y} r="1.2" fill="#c9d2d6" />
        ))}
        {[
          [36, 112],
          [73, 112],
        ].map(([x, y]) => (
          <path key={x} d={`M${x} ${y} h11 v8 h-11 Z M${x} ${y} l5.5 3 l5.5 -3`} fill="none" stroke="#2c373c" strokeWidth="0.8" />
        ))}
        {[
          [34, 128],
          [73, 128],
        ].map(([x, y]) => (
          <path key={x} d={`M${x} ${y} h13 v11 h-13 Z M${x} ${y} h13 v3 h-13`} fill="none" stroke="#2c373c" strokeWidth="0.8" />
        ))}
      </Robe>
    ) : (
      <Robe g="f" fill="#62737b" line="#36454b" collar={null}>
        <path d="M49.6 99 L59.3 110 L69 99 L68.6 93.6 Q59.3 97.6 50 93.6 Z" fill="#55666e" stroke="#36454b" strokeWidth="0.8" />
        <path d="M59.3 110 V141" stroke="#36454b" strokeWidth="0.9" />
        {[115, 122].map((y) => (
          <circle key={y} cx="61" cy={y} r="1.2" fill="#d6dde0" />
        ))}
        <rect x="21" y="128" width="78" height="5" fill="#3f4e55" />
        <rect x="56" y="127.4" width="6.6" height="6.2" rx="1" fill="none" stroke="#d6dde0" strokeWidth="1" />
        <path d="M70 114 q5 2 10 0" stroke="#36454b" strokeWidth="0.8" fill="none" />
        <path d="M39 114 q5 2 10 0" stroke="#36454b" strokeWidth="0.8" fill="none" />
      </Robe>
    ),
  // 치파오(旗袍) — 여: 높은 깃·대각선 여밈·꽃 / 남: 같은 결의 장삼(长衫), 둥근 무늬
  cos_outfit_qipao: (g) =>
    g === "f" ? (
      <Robe g="f" fill="#2c4a8a" line="#18295a" collar="#24407a">
        <path d={GEO.f.slant} fill="none" stroke="#e9c46a" strokeWidth="1.4" />
        {SLANT_KNOTS.f.map(([x, y]) => (
          <Knot key={x} x={x} y={y} c="#f2d58a" w={5} />
        ))}
        {[
          [38, 118],
          [47, 131],
          [70, 125],
          [80, 136],
          [57, 139],
        ].map(([x, y]) => (
          <g key={`${x}${y}`}>
            <Flower x={x} y={y} c="#f2a7c3" r={2.6} />
            <path d={`M${x + 2} ${y + 2.5} q3 2 5 0`} stroke="#6fae8a" strokeWidth="1" fill="none" />
          </g>
        ))}
        <path d="M49.6 101.4 Q59.3 105 69 101.4 M50.1 92.2 Q59.3 95.4 68.5 92.2" stroke="#e9c46a" strokeWidth="0.9" fill="none" />
      </Robe>
    ) : (
      <Robe g="m" fill="#22355f" line="#121d38" collar="#1b2b4f">
        <path d={GEO.m.slant} fill="none" stroke="#121d38" strokeWidth="1.1" />
        {SLANT_KNOTS.m.map(([x, y]) => (
          <Knot key={x} x={x} y={y} c="#c8d3ea" w={5} />
        ))}
        {[
          [40, 122],
          [74, 132],
          [48, 138],
        ].map(([x, y]) => (
          <g key={x} fill="none" stroke="#3b5287" strokeWidth="1">
            <circle cx={x} cy={y} r="4" />
            <circle cx={x} cy={y} r="1.6" />
          </g>
        ))}
      </Robe>
    ),
  // 샹윈사(香云纱) — 광둥 순더의 윤기 나는 비단, 남: 가운데 단추 / 여: 대각선 여밈
  cos_outfit_xiangyun: (g) => (
    <Robe g={g} fill="#3b2a24" line="#1e1411" collar="#2e201b">
      <path d="M30 112 Q36 124 33 141 M88 112 Q83 126 86 141" stroke="#6b5045" strokeWidth="3" fill="none" opacity="0.55" />
      <path d="M42 106 Q45 116 43 126" stroke="#8a6656" strokeWidth="1.6" fill="none" opacity="0.4" />
      {g === "m" ? (
        <>
          <path d="M59.8 101 V141" stroke="#1e1411" strokeWidth="0.9" />
          {[107, 114, 121, 128, 135].map((y) => (
            <circle key={y} cx="59.8" cy={y} r="1.5" fill="#c49a6c" stroke="#7a5a3a" strokeWidth="0.4" />
          ))}
        </>
      ) : (
        <>
          <path d={GEO.f.slant} fill="none" stroke="#1e1411" strokeWidth="1.1" />
          {SLANT_KNOTS.f.map(([x, y]) => (
            <Knot key={x} x={x} y={y} c="#c49a6c" w={5} />
          ))}
          <path d="M21 136 Q60 131 99 136" stroke="#c49a6c" strokeWidth="1" fill="none" opacity="0.7" />
        </>
      )}
    </Robe>
  ),
  // 티베트 추바 — 남: 털 깃 대각선 + 허리띠 / 여: 흰 블라우스 깃 + 줄무늬 앞치마(邦典)
  cos_outfit_tibetan: (g) =>
    g === "m" ? (
      <Robe g="m" fill="#7a2e2e" line="#4c1a1a" collar={null}>
        <path d="M48.6 96 Q56 99 60 101 L84 128 L76 132 L52 104 Q48 100 48.6 96 Z" fill="#f3ece0" stroke="#cdbfa8" strokeWidth="0.8" />
        <path d="M71 96 Q66 99 61 102" stroke="#f3ece0" strokeWidth="4" fill="none" strokeLinecap="round" />
        <rect x="12" y="130" width="96" height="6" fill="#e0a43a" stroke="#a8761f" strokeWidth="0.6" />
        <circle cx="44" cy="133" r="2.2" fill="#2a9d8f" />
      </Robe>
    ) : (
      <Robe g="f" fill="#6e2a35" line="#43161e" collar="#f5f0e6" collarLine="#cdbfa8">
        <path d="M50 99.2 L59.3 108 L68.6 99.2 L66 104 L59.3 111 L52.6 104 Z" fill="#f5f0e6" />
        <path d={GEO.f.slant} fill="none" stroke="#e0a43a" strokeWidth="1.2" />
        <rect x="33" y="122" width="53" height="19" fill="#f5f0e6" />
        {["#d9372a", "#2a9d58", "#f2c230", "#2f6db5", "#d9372a", "#f2c230"].map((c, i) => (
          <rect key={i} x="33.6" y={123 + i * 3} width="51.8" height="3" fill={c} />
        ))}
        <rect x="18" y="119" width="84" height="3.4" fill="#e0a43a" />
      </Robe>
    ),
  // 몽골 델 — 남: 금색 테 대각선 + 주황 허리띠 / 여: 솟은 어깨·은 장식
  cos_outfit_mongol: (g) =>
    g === "m" ? (
      <Robe g="m" fill="#2f6db5" line="#1a4378" collar="#f2c230" collarLine="#a8841a">
        <path d={GEO.m.slant} fill="none" stroke="#f2c230" strokeWidth="3" />
        <rect x="11" y="124" width="98" height="8" fill="#e8742c" stroke="#a84d16" strokeWidth="0.6" />
        <path d="M30 132 V141 M90 132 V141" stroke="#f2c230" strokeWidth="2" />
      </Robe>
    ) : (
      <g>
        <path d="M15 114 Q14 102 26 104 Q30 106 30 112 Z M105 114 Q106 102 94 104 Q90 106 90 112 Z" fill="#4a86c9" stroke="#1a4378" strokeWidth="0.8" />
        <Robe g="f" fill="#4a86c9" line="#1a4378" collar="#f2c230" collarLine="#a8841a">
          <path d={GEO.f.slant} fill="none" stroke="#f2c230" strokeWidth="2.6" />
          <path d="M18 110 Q24 104 30 110 M102 110 Q96 104 90 110" stroke="#f2c230" strokeWidth="1.6" fill="none" />
          <rect x="15" y="128" width="90" height="6" fill="#e86a8a" stroke="#a83a5a" strokeWidth="0.6" />
          {[48, 54, 60, 66].map((x) => (
            <circle key={x} cx={x - 0.7} cy="137.5" r="1.5" fill="#dfe3ea" stroke="#9aa3ad" strokeWidth="0.4" />
          ))}
          <circle cx="49.6" cy="106" r="1.6" fill="#d9372a" />
        </Robe>
      </g>
    ),
  // 다이족 — 여: 몸에 붙는 짧은 상의 + 통치마 / 남: 깃 없는 흰 저고리 + 허리천
  cos_outfit_dai: (g) =>
    g === "f" ? (
      <Robe g="f" fill="#f6c1cf" line="#c27a8f" collar={null}>
        <path d="M50 99.2 Q59.3 106 68.6 99.2" fill="none" stroke="#c27a8f" strokeWidth="0.9" />
        <path d="M59.3 104 V118" stroke="#c27a8f" strokeWidth="0.8" />
        {[108, 113].map((y) => (
          <circle key={y} cx="59.3" cy={y} r="1" fill="#fff" />
        ))}
        <path d="M14 120 Q60 116 106 120 L110.5 141 L8.5 141 Z" fill="#2a9d8f" stroke="#17675e" strokeWidth="0.8" />
        <rect x="13" y="118.4" width="94" height="3" fill="#e9c46a" />
        {[127, 135].map((y) => (
          <path key={y} d={`M13 ${y} ${Array.from({ length: 12 }, (_, i) => `L${17 + i * 8} ${y - 3} L${21 + i * 8} ${y}`).join(" ")}`} fill="none" stroke="#f2e3a0" strokeWidth="1.2" />
        ))}
      </Robe>
    ) : (
      <Robe g="m" fill="#f3efe6" line="#b5aa93" collar={null}>
        <path d="M48.6 96 Q59.8 103 71 96" fill="none" stroke="#b5aa93" strokeWidth="0.9" />
        <path d="M59.8 101 V141" stroke="#b5aa93" strokeWidth="0.8" />
        {[107, 114, 121].map((y) => (
          <Knot key={y} x={59.8} y={y} c="#8a7c60" w={5} />
        ))}
        <rect x="11" y="128" width="98" height="7" fill="#2a9d8f" stroke="#17675e" strokeWidth="0.6" />
        <path d="M11 131.5 H109" stroke="#e9c46a" strokeWidth="0.9" />
      </Robe>
    ),
  // 아틀라스(艾德莱斯) 비단 — 여: 물결 무늬 원피스 / 남: 세로 줄무늬 차판 + 허리띠
  cos_outfit_atlas: (g) =>
    g === "f" ? (
      <Robe g="f" fill="#d9372a" line="#8f1f16" collar={null}>
        <path d="M50 99.2 Q59.3 107 68.6 99.2" fill="none" stroke="#8f1f16" strokeWidth="0.9" />
        {["#f2c230", "#2f6db5", "#2a9d58", "#f2c230", "#2f6db5", "#2a9d58", "#f2c230"].map((c, i) => (
          <path key={`z${i}`} d={`M${30 + i * 10} 108 l3 5 -3 5 3 5 -3 5 3 5 -3 5 3 5`} fill="none" stroke={c} strokeWidth="2.6" strokeLinejoin="round" />
        ))}
      </Robe>
    ) : (
      <Robe g="m" fill="#3b2f63" line="#211a3a" collar={null}>
        <path d="M48.6 96 L59.8 112 L71 96" fill="#f3efe6" stroke="#b5aa93" strokeWidth="0.8" />
        {[30, 38, 46, 74, 82, 90].map((x, i) => (
          <path key={x} d={`M${x} ${106 - Math.abs(x - 60) / 10} V141`} stroke={i % 2 ? "#2a9d58" : "#c8a24a"} strokeWidth="2.2" />
        ))}
        <path d="M59.8 112 V141" stroke="#211a3a" strokeWidth="1" />
        <rect x="11" y="127" width="98" height="6" fill="#d9372a" stroke="#8f1f16" strokeWidth="0.6" />
      </Robe>
    ),
  // 먀오족 — 여: 은 목걸이(银项圈)와 수놓은 띠 / 남: 짙은 저고리 + 수놓은 띠
  cos_outfit_miao: (g) =>
    g === "f" ? (
      <Robe g="f" fill="#23264a" line="#11132a" collar={null}>
        <path d="M27 110 Q59.3 126 91.6 110 L92 116 Q59.3 132 27 116 Z" fill="#d9372a" />
        <path d="M27 116 Q59.3 132 92 116" stroke="#f2c230" strokeWidth="1.6" fill="none" />
        {[0, 1, 2].map((i) => (
          <path key={i} d={`M${49 - i * 3.5} ${98 + i * 3.4} Q59.3 ${107 + i * 4.6} ${69.6 + i * 3.5} ${98 + i * 3.4}`} fill="none" stroke="#e7ebf1" strokeWidth={2.6 - i * 0.3} strokeLinecap="round" />
        ))}
        {[47, 53, 59.3, 65.6, 71.6].map((x) => (
          <path key={x} d={`M${x} ${113 + (Math.abs(x - 59.3) < 1 ? 1.4 : 0)} v4`} stroke="#e7ebf1" strokeWidth="1.2" strokeLinecap="round" />
        ))}
      </Robe>
    ) : (
      <Robe g="m" fill="#23264a" line="#11132a" collar="#1a1c38">
        <path d={GEO.m.slant} fill="none" stroke="#d9372a" strokeWidth="3" />
        <path d={GEO.m.slant} fill="none" stroke="#f2c230" strokeWidth="0.9" />
        <rect x="11" y="128" width="98" height="7" fill="#d9372a" />
        <path d="M11 131.5 H109" stroke="#f2c230" strokeWidth="1" strokeDasharray="2 2" />
      </Robe>
    ),
  // 경극 — 남: 붉은 관복 + 둥근 흉배·옥대 / 여: 화단(花旦) 구름 어깨장식(云肩) + 물소매
  cos_outfit_opera: (g) =>
    g === "m" ? (
      <Robe g="m" fill="#c0392b" line="#7d1d17" collar="#2a9d58" collarLine="#17675e">
        <path d={GEO.m.slant} fill="none" stroke="#2a9d58" strokeWidth="2.4" />
        <circle cx="59.8" cy="118" r="9" fill="#d84a3b" stroke="#f2c230" strokeWidth="1.8" />
        <path d="M54.6 118 Q59.8 111 65 118 Q59.8 125 54.6 118" fill="#f2c230" />
        <path d="M12 131 Q60 141 108 131" stroke="#e6d07a" strokeWidth="4" fill="none" />
        <path d="M8.5 141 L10 133 L22 141 Z M111 141 L110 133 L98 141 Z" fill="#fbf7f0" />
      </Robe>
    ) : (
      <Robe g="f" fill="#e9799a" line="#a3405e" collar="#f7d6e0" collarLine="#c27a8f">
        {/* 구름 어깨장식 */}
        <path d="M28 108 Q32 100 40 104 Q44 97 51 101 Q59.3 108 67.6 101 Q74.6 97 78.6 104 Q86.6 100 90.6 108 Q86 114 80 113 Q76 120 69 117 Q59.3 124 49.6 117 Q42.6 120 38.6 113 Q32.6 114 28 108 Z" fill="#f2c230" stroke="#a8841a" strokeWidth="0.7" />
        <path d="M34 109 Q40 106 44 110 M74.6 110 Q78.6 106 84.6 109 M53 112 Q59.3 116 65.6 112" stroke="#d9372a" strokeWidth="1" fill="none" />
        <Flower x={59.3} y={128} c="#fbe3ea" r={3} />
        <path d="M8.5 141 C9 134 11 130 14 128 L22 141 Z M110.5 141 C110 134 108 130 105 128 L97 141 Z" fill="#fbf7f0" stroke="#d8cfc2" strokeWidth="0.6" />
      </Robe>
    ),
};

/** 머리 꼭대기에 얹는 모자(머리띠·꽃장식처럼 머리 둘레에 두르는 것은 제외) */
const HAT_CAPS = new Set(["cos_hat_doppa", "cos_hat_hakka", "cos_hat_mongol", "cos_hat_tibetan", "cos_hat_harbin", "cos_hat_beret", "cos_hat_qingdao"]);

const HATS: Record<string, () => ReactNode> = {
  // 상하이 베레모
  cos_hat_beret: () => (
    <g>
      <path d="M33 40 Q30 22 56 21 Q86 20 88 36 Q80 44 60 45 Q42 45 33 40 Z" fill="#3a2f3a" stroke="#1e181e" strokeWidth="0.7" />
      <path d="M38 44 Q60 49 82 43" stroke="#2a222a" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M58 21 l1 -4" stroke="#1e181e" strokeWidth="1.6" strokeLinecap="round" />
    </g>
  ),
  // 칭다오 해변의 흰 선원 모자
  cos_hat_qingdao: () => (
    <g>
      <path d="M37 46 L38 32 Q60 24 82 32 L83 46 Q60 42 37 46 Z" fill="#fbfbf8" stroke="#a9b2c2" strokeWidth="0.8" />
      <path d="M35 46 Q60 40 85 46 L84 49 Q60 44 36 49 Z" fill="#23408e" />
      <path d="M44 37 Q60 33 76 37" stroke="#23408e" strokeWidth="1" fill="none" />
    </g>
  ),
  // 하얼빈 귀달이 털모자(雷锋帽)
  cos_hat_harbin: () => (
    <g>
      <path d="M38 44 Q38 20 60 20 Q82 20 82 44 Z" fill="#3c5a3f" stroke="#273c29" strokeWidth="0.8" />
      <path d="M36 42 Q60 34 84 42 L84 48 Q60 40 36 48 Z" fill="#d9c7a8" />
      {/* 귀덮개는 위로 접어 묶은 모양 */}
      <path d="M37 42 Q31 34 36 27 Q41 30 42 40 Z M83 42 Q89 34 84 27 Q79 30 78 40 Z" fill="#d9c7a8" stroke="#b8a382" strokeWidth="0.6" />
      <circle cx="60" cy="28" r="2.4" fill="#273c29" />
    </g>
  ),
  // 청두 판다 귀 머리띠
  cos_hat_chengdu: () => (
    <g>
      <path d="M38 40 Q60 22 82 40" fill="none" stroke="#26262a" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="41" cy="31" r="6.5" fill="#26262a" />
      <circle cx="79" cy="31" r="6.5" fill="#26262a" />
      <circle cx="41" cy="31" r="3" fill="#4a4a50" />
      <circle cx="79" cy="31" r="3" fill="#4a4a50" />
      <path d="M68 27 l3 -4 l1 5 Z" fill="#6aa84f" />
    </g>
  ),
  // 시안 대당불야성의 당나라풍 꽃 장식(唐风花冠)
  cos_hat_xian: () => (
    <g>
      <path d="M42 36 Q60 24 78 36" fill="none" stroke="#e9c46a" strokeWidth="2" />
      {[
        [46, 31, "#e2557a"],
        [60, 26, "#d9372a"],
        [74, 31, "#e2557a"],
      ].map(([x, y, c]) => (
        <g key={String(x)}>
          {[0, 72, 144, 216, 288].map((a) => (
            <circle key={a} cx={Number(x) + Math.cos((a * Math.PI) / 180) * 3.2} cy={Number(y) + Math.sin((a * Math.PI) / 180) * 3.2} r="2.6" fill={String(c)} />
          ))}
          <circle cx={Number(x)} cy={Number(y)} r="1.6" fill="#f2c230" />
        </g>
      ))}
      <path d="M78 36 Q84 44 82 54" stroke="#e9c46a" strokeWidth="1" fill="none" />
      <circle cx="82" cy="55" r="1.4" fill="#2a9d8f" />
    </g>
  ),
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
      <path d="M36.5 46 L37.5 30 Q60 22 82.5 30 L83.5 46 Q60 41 36.5 46 Z" fill="#1f5c4a" stroke="#123a2e" strokeWidth="0.7" />
      <path d="M37.5 30 Q60 22 82.5 30 Q60 34 37.5 30 Z" fill="#287a62" />
      {[44, 52, 60, 68, 76].map((x) => (
        <path key={x} d={`M${x} 35 l2 2.4 -2 2.4 -2 -2.4 Z`} fill="#fbf7f0" />
      ))}
      <path d="M36.5 46 Q60 41 83.5 46" stroke="#e9c46a" strokeWidth="1" fill="none" />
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
  // 우한 러간몐(热干面)
  cos_acc_reganmian: () => (
    <g transform="translate(88 110)">
      <path d="M-12 -2 Q-11 9 0 9 Q11 9 12 -2 Z" fill="#f7f5f0" stroke="#8fb3c9" strokeWidth="0.7" />
      <path d="M-12 -2 Q-11 0 -10 1 H10 Q11 0 12 -2" fill="none" stroke="#2f6db5" strokeWidth="1" />
      <ellipse cx="0" cy="-2" rx="11" ry="3.4" fill="#e9c46a" />
      {[-6, -2, 2, 6].map((x) => (
        <path key={x} d={`M${x - 2} -3 q2 2 4 0`} stroke="#c99a3a" strokeWidth="0.8" fill="none" />
      ))}
      <ellipse cx="1" cy="-3" rx="4.4" ry="1.4" fill="#a8641f" />
      {[-4, -1, 4].map((x) => (
        <circle key={x} cx={x} cy="-3.4" r="0.7" fill="#6aa84f" />
      ))}
      <path d="M8 -4 L16 -14 M10 -3 L18 -12" stroke="#8a5a3b" strokeWidth="0.9" />
    </g>
  ),
  // 홍콩 보로바오(菠萝包) — 버터 한 조각 끼운 '菠萝油'
  cos_acc_boluobao: () => (
    <g transform="translate(88 106)">
      <ellipse cx="0" cy="2" rx="11" ry="7" fill="#e2a24a" stroke="#a8641f" strokeWidth="0.7" />
      <path d="M-11 2 Q0 -1 11 2" fill="#f2d48a" />
      <path d="M-11 2 Q-10 -6 0 -6 Q10 -6 11 2 Z" fill="#f2c25a" stroke="#a8641f" strokeWidth="0.6" />
      <path d="M-7 -4 L-1 2 M-2 -6 L5 1 M4 -5 L9 0 M-8 0 L-3 -5 M-2 2 L4 -4 M4 2 L8 -2" stroke="#c9862e" strokeWidth="0.6" />
      <rect x="-6" y="1.4" width="12" height="2.6" rx="0.6" fill="#fff4b8" />
    </g>
  ),
  // 톈진 마화(麻花)
  cos_acc_mahua: () => (
    <g transform="translate(88 108) rotate(-30)">
      {[-9, -3, 3, 9].map((x, i) => (
        <ellipse key={x} cx={x} cy="0" rx="4.2" ry="2.6" fill={i % 2 ? "#b8702a" : "#d18a3a"} transform={`rotate(${i % 2 ? 30 : -30} ${x} 0)`} stroke="#8a4a1a" strokeWidth="0.5" />
      ))}
      {[-8, -2, 4, 9].map((x) => (
        <circle key={x} cx={x} cy="-1" r="0.5" fill="#f7f3ea" />
      ))}
    </g>
  ),
  // 상하이 다바이투 우유사탕(大白兔奶糖)
  cos_acc_whiterabbit: () => (
    <g transform="translate(88 108)">
      <path d="M-12 -4 L-7 -2 L-7 2 L-12 4 Z M12 -4 L7 -2 L7 2 L12 4 Z" fill="#f7f9fb" stroke="#9fb3d1" strokeWidth="0.5" />
      <rect x="-7.5" y="-4" width="15" height="8" rx="3" fill="#f7f9fb" stroke="#9fb3d1" strokeWidth="0.6" />
      <path d="M-7.5 -1.6 H7.5 M-7.5 1.6 H7.5" stroke="#2f6db5" strokeWidth="0.9" />
      <circle cx="0" cy="0" r="1.8" fill="#fff" stroke="#d9372a" strokeWidth="0.6" />
    </g>
  ),
  // 하얼빈 중앙대가 마뎨얼 아이스바(马迭尔冰棍)
  cos_acc_madier: () => (
    <g transform="translate(88 98)">
      <rect x="-1" y="10" width="2" height="9" rx="0.8" fill="#d8b878" />
      <rect x="-5" y="-6" width="10" height="17" rx="4.4" fill="#fbf4e3" stroke="#d9cdb5" strokeWidth="0.6" />
      <path d="M-3 -2 Q0 -4 3 -2" stroke="#e9dfc8" strokeWidth="1" fill="none" />
    </g>
  ),
  // 베이징 탕후루(冰糖葫芦)
  cos_acc_tanghulu: () => (
    <g transform="translate(88 110)">
      <path d="M0 6 V-30" stroke="#c9a46a" strokeWidth="1.2" />
      {[-26, -19, -12, -5].map((y) => (
        <g key={y}>
          <circle cx="0" cy={y} r="3.6" fill="#d9372a" />
          <circle cx="-1.2" cy={y - 1.2} r="1" fill="#fff" opacity="0.7" />
        </g>
      ))}
    </g>
  ),
  // 상하이 — 카페가 가장 많은 도시, 테이크아웃 커피
  cos_acc_coffee: () => (
    <g transform="translate(88 100)">
      <path d="M-6 0 L6 0 L4.6 15 L-4.6 15 Z" fill="#f7f3ea" stroke="#b5aa93" strokeWidth="0.6" />
      <rect x="-6.8" y="-3" width="13.6" height="3.2" rx="1.2" fill="#3b2a24" />
      <rect x="-5.6" y="5" width="11.2" height="5" fill="#2f5d50" />
      <circle cx="0" cy="7.5" r="1.6" fill="#f7f3ea" />
    </g>
  ),
  // 충칭 훠궈(火锅) — 원앙솥
  cos_acc_hotpot: () => (
    <g transform="translate(88 110)">
      <ellipse cx="0" cy="0" rx="13" ry="4.6" fill="#8a5a3b" />
      <path d="M-13 0 Q-12 9 0 9 Q12 9 13 0" fill="#b07a4a" />
      <path d="M-11 -0.6 A11 3.6 0 0 1 0 -3.6 V3 A11 3.6 0 0 1 -11 -0.6 Z" fill="#d9372a" />
      <path d="M0 -3.6 A11 3.6 0 0 1 11 -0.6 A11 3.6 0 0 1 0 3 Z" fill="#f2e6c9" />
      {[-7, -4].map((x) => (
        <circle key={x} cx={x} cy="-0.6" r="1" fill="#7a1d12" />
      ))}
      <path d="M-4 -6 q1 -3 0 -6 M4 -6 q-1 -3 0 -6" stroke="#cfd6dc" strokeWidth="1" fill="none" opacity="0.8" />
    </g>
  ),
  // 시안 러우자모(肉夹馍)
  cos_acc_roujiamo: () => (
    <g transform="translate(88 106)">
      <ellipse cx="0" cy="0" rx="10" ry="8" fill="#e6c48a" stroke="#b58b4a" strokeWidth="0.7" />
      <path d="M-9.6 1 Q0 -2 9.6 1 Q0 5 -9.6 1 Z" fill="#8a4a2b" />
      <path d="M-5 -4 Q0 -6 5 -4" stroke="#c9a061" strokeWidth="0.8" fill="none" />
      <circle cx="-5" cy="1.4" r="0.9" fill="#6aa84f" />
      <rect x="-8" y="3.4" width="16" height="6" rx="1" fill="#f7f3ea" opacity="0.92" />
    </g>
  ),
  // 항저우 룽징차(龙井茶) 유리컵
  cos_acc_longjing: () => (
    <g transform="translate(88 100)">
      <path d="M-5.5 -2 L5.5 -2 L4.6 15 L-4.6 15 Z" fill="#d9eccf" opacity="0.75" stroke="#9fbf95" strokeWidth="0.6" />
      <path d="M-5.2 3 L5.2 3 L4.6 15 L-4.6 15 Z" fill="#b5d67a" opacity="0.8" />
      {[
        [-2, 6, 20],
        [1.6, 9, -30],
        [-0.6, 12, 60],
      ].map(([x, y, r]) => (
        <ellipse key={y} cx={x} cy={y} rx="1" ry="2.4" fill="#5e8f3a" transform={`rotate(${r} ${x} ${y})`} />
      ))}
    </g>
  ),
  // 선전 — 스마트폰 QR 결제
  cos_acc_phone: () => (
    <g transform="translate(88 104)">
      <rect x="-6" y="-11" width="12" height="22" rx="2.2" fill="#2b2d33" />
      <rect x="-5" y="-9" width="10" height="17.6" rx="1" fill="#f7f9fb" />
      <rect x="-3.4" y="-5.6" width="6.8" height="6.8" fill="#fff" stroke="#2b2d33" strokeWidth="0.5" />
      {[
        [-3, -5.2],
        [1, -5.2],
        [-3, -1.2],
        [-0.6, -2.8],
        [1.4, -1],
      ].map(([x, y]) => (
        <rect key={`${x}${y}`} x={x} y={y} width="2" height="2" fill="#2b2d33" />
      ))}
      <rect x="-3.4" y="3" width="6.8" height="1.6" rx="0.8" fill="#1aad19" />
    </g>
  ),
  // 마카오 포르투갈식 에그타르트(葡式蛋挞)
  cos_acc_eggtart: () => (
    <g transform="translate(88 108)">
      <path d="M-9 -2 L9 -2 L7 5 L-7 5 Z" fill="#e2b46a" stroke="#b58b4a" strokeWidth="0.6" />
      <ellipse cx="0" cy="-2" rx="9" ry="3" fill="#d39b4e" />
      <ellipse cx="0" cy="-2.4" rx="7.4" ry="2.3" fill="#f6d06b" />
      <ellipse cx="2" cy="-2.6" rx="2.6" ry="1" fill="#a8641f" opacity="0.75" />
      <ellipse cx="-3" cy="-2" rx="1.6" ry="0.7" fill="#b8702a" opacity="0.6" />
    </g>
  ),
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
  // 충칭 훙야둥(洪崖洞) 야경 — 절벽에 층층이 불 켜진 건물
  cos_bg_chongqing: () => (
    <g>
      <rect width="120" height="140" fill="#1b1f3b" />
      <path d="M0 40 L12 46 L12 140 L0 140 Z M108 50 L120 44 V140 H108 Z" fill="#2a2f55" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <g key={i}>
          <rect x={6 + i * 2} y={58 + i * 12} width={108 - i * 4} height="10" fill="#3a2a2a" />
          <path d={`M${4 + i * 2} ${58 + i * 12} L${60} ${52 + i * 12} L${116 - i * 2} ${58 + i * 12}`} fill="#4a2f2a" />
          {Array.from({ length: 9 - i }, (_, k) => (
            <rect key={k} x={12 + i * 2 + k * (96 - i * 4) / (9 - i)} y={61 + i * 12} width="5" height="4" fill={k % 3 ? "#f6c35b" : "#ff9a3c"} opacity="0.9" />
          ))}
        </g>
      ))}
      <rect y="128" width="120" height="12" fill="#22305a" />
    </g>
  ),
  // 하얼빈 빙설대세계(冰雪大世界) 얼음 성
  cos_bg_harbin: () => (
    <g>
      <rect width="120" height="140" fill="#0f2a4a" />
      {[14, 40, 78, 104].map((x, i) => (
        <circle key={x} cx={x} cy={18 + (i % 2) * 10} r="0.9" fill="#fff" />
      ))}
      <path d="M8 140 V84 L16 74 L24 84 V140 Z M96 140 V80 L104 68 L112 80 V140 Z" fill="#7fd1e8" opacity="0.75" />
      <path d="M28 140 V70 L38 56 L48 70 V140 Z M72 140 V66 L82 52 L92 66 V140 Z" fill="#a6e3f2" opacity="0.85" />
      <path d="M46 140 V60 L60 36 L74 60 V140 Z" fill="#c9f0fa" opacity="0.9" />
      <path d="M60 36 V26" stroke="#c9f0fa" strokeWidth="1.5" />
      <path d="M46 140 V60 L60 36 L74 60 V140" fill="none" stroke="#e86ab0" strokeWidth="0.8" opacity="0.8" />
    </g>
  ),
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
const EARS_SHOWN = new Set(["h13", "h14", "h15"]);
const DEFAULT_HAIR: Record<AvatarGender, string> = { male: "h04", female: "h12" };

// 예전 SVG 머리(얼굴 크기 44)에 맞춰 그린 모자·소품·중국풍 의상을 새 몸 크기에 맞추는 변환
const HEAD_FIT = "translate(60 10) scale(1.42) translate(-60 -30)";
const ACC_FIT = "translate(60 16) scale(1.28) translate(-60 -30)";

// 남자 머리 개별 보정(머리 중심 60,40 기준) — 너무 크거나 낮게 앉은 머리
const HAIR_TWEAK: Record<string, string> = {
  h01: "translate(60 44) scale(0.93) translate(-60 -44)",
  h04: "translate(60 44) scale(1.07) translate(-60 -44) translate(0 -3.5)",
  h08: "translate(60 44) scale(1.03 1) translate(-60 -44)",
};
// 상의 위치 보정 — 원래 자리에서 살짝만 내린다
const TOP_FIT = { dy: { m: 2.5, f: 2.5 }, sx: 1, sy: 1 };
// 옷 그림은 '옷만 놓고 그린' 그림이라 깃 안쪽(뒷깃 안감)이 목 자리를 덮는다.
// 실제로 입은 것처럼 깃 안쪽을 목 모양으로 비워, 목이 깃 속으로 들어가고 앞깃·옆깃이 목을 살짝 덮게 한다.
// [목 자리 반너비, 옷 윗선에서 앞깃까지 깊이, 모양 u=둥근 깃·v=V넥]
const NECK_CUT: Record<string, [number, number, "u" | "v"]> = {
  t01: [10, 21, "v"], t02: [10.5, 16, "u"], t03: [10.5, 18, "u"], t04: [10, 16, "v"], t05: [10, 14, "u"],
  t06: [10.5, 7, "u"], t07: [10, 11, "u"], t08: [10, 19, "v"], t09: [10.5, 9, "u"], t10: [10.5, 7, "u"],
  t11: [10, 22, "v"], t12: [10.5, 6, "u"], t13: [10, 15, "v"], t14: [10.5, 16, "u"], t15: [10, 8, "u"],
};
const NECK_CX = { m: 59.3, f: 59.0 };
function neckCutPath(id: string, top: number, cx: number): string | null {
  const c = NECK_CUT[id];
  if (!c) return null;
  const [hw, d, k] = c;
  const y0 = top - 8;
  return k === "v"
    ? `M${cx - hw} ${y0} H${cx + hw} V${top + d * 0.25} L${cx + 2} ${top + d} Q${cx} ${top + d + 1.2} ${cx - 2} ${top + d} L${cx - hw} ${top + d * 0.25} Z`
    : `M${cx - hw} ${y0} H${cx + hw} V${top + d * 0.3} Q${cx + hw} ${top + d} ${cx} ${top + d} Q${cx - hw} ${top + d} ${cx - hw} ${top + d * 0.3} Z`;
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
  const uid = useId().replace(/:/g, "");
  const hat = looks.hat ? HATS[looks.hat] : undefined;
  // 모자는 머리를 자르지 않고 머리 꼭대기에 작게 얹는다(머리띠·꽃장식은 머리 둘레에 맞춤)
  const cap = !!hat && HAT_CAPS.has(looks.hat!);
  const acc = looks.acc ? ACCS[looks.acc] : undefined;
  const bg = (looks.bg && BGS[looks.bg]) || BGS.base;
  const a = animated ? "" : " cav-still";
  const gender: AvatarGender = looks.gender === "male" ? "male" : "female";
  const g = gender === "male" ? "m" : "f";
  const base = AVATAR_ASSETS.bases[g];
  const hair = AVATAR_ASSETS.hairs.find((h) => h.id === looks.hair && h.gender === g) ?? AVATAR_ASSETS.hairs.find((h) => h.id === DEFAULT_HAIR[gender])!;
  const hb = hair.place![g];
  const capFit = `translate(60 ${hb[1] + 8.5}) scale(1.02) translate(-60 -46)`;
  const top = AVATAR_ASSETS.tops.find((t) => t.id === looks.top && t.place && t.gender === g);
  const color = HAIR_COLORS.find((c) => c.id === looks.hairColor) ?? HAIR_COLORS[0];
  const costume = looks.outfit ? OUTFITS[looks.outfit] : undefined;
  const hairFilter = color.matrix ? `url(#hc-${uid})` : undefined;
  const [ex1, ex2, ey, erx, ery] = base.eyes;
  return (
    <svg viewBox="0 0 120 140" width={size} height={(size * 140) / 120} role="img" aria-label={title} className={`cav${a}`}>
      <defs>
        <clipPath id={`clip-${uid}`}>
          <rect width="120" height="140" rx="22" />
        </clipPath>
        {g === "f" && (
          // 여자 머리는 얼굴(눈썹 아래)과 목을 가리지 않도록 그 자리만 비운다
          <mask id={`face-${uid}`} maskUnits="userSpaceOnUse" x="-60" y="-80" width="240" height="300">
            <rect x="-60" y="-80" width="240" height="300" fill="#fff" />
            <image href="/avatar/face_f.webp" x="0" y="0" width="120" height="140" preserveAspectRatio="none" />
          </mask>
        )}
        {top && !costume && NECK_CUT[top.id] && (
          <mask id={`neck-${uid}`} maskUnits="userSpaceOnUse" x="-40" y="-40" width="200" height="260">
            <rect x="-40" y="-40" width="200" height="260" fill="#fff" />
            <path d={neckCutPath(top.id, top.place![g][1] + TOP_FIT.dy[g], NECK_CX[g])!} fill="#000" />
          </mask>
        )}
        {/* 남자 머리: 머리 아래로 옅은 그림자를 드리워 이마·관자놀이 경계를 자연스럽게 */}
        <filter id={`hs-${uid}`} x="-10%" y="-10%" width="120%" height="130%" colorInterpolationFilters="sRGB">
          <feDropShadow dx="0" dy="1.3" stdDeviation="1.1" floodColor="#6b3f2a" floodOpacity="0.32" />
        </filter>
        {color.matrix && (
          <filter id={`hc-${uid}`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="matrix" values={color.matrix} />
          </filter>
        )}
      </defs>
      <g clipPath={`url(#clip-${uid})`}>
        {bg()}
        {/* 머리 꼭대기·모자까지 액자 안에 들어오도록 몸 전체를 살짝 줄여 아래쪽에 맞춤 */}
        <g transform="translate(60 140) scale(0.84) translate(-60 -140)">
        <g className="cav-body">
          {/* 상의를 입으면 기본 파란 티셔츠를 뺀 몸(목·가슴만)을 깔아 깃 위로 목이 보이게 한다 */}
          <image href={`/avatar/base_${g}${top && !costume ? "_bare" : ""}.webp`} x={base.place[0]} y={base.place[1]} width={base.place[2]} height={base.place[3]} />
          {costume ? (
            costume(g)
          ) : (
            top && (
              <g mask={NECK_CUT[top.id] ? `url(#neck-${uid})` : undefined}>
              <image
                href={`/avatar/${top.id}.webp`}
                x={top.place![g][0] - (top.place![g][2] * (TOP_FIT.sx - 1)) / 2}
                y={top.place![g][1] + TOP_FIT.dy[g]}
                width={top.place![g][2] * TOP_FIT.sx}
                height={top.place![g][3] * TOP_FIT.sy}
                preserveAspectRatio="none"
              />
              </g>
            )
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
          {/* 머리 — 원본 그림의 얼굴 구멍을 얼굴에 맞춰 통째로 앞에 */}
          <g mask={g === "f" ? `url(#face-${uid})` : undefined} filter={g === "m" ? `url(#hs-${uid})` : undefined}>
            <g transform={HAIR_TWEAK[hair.id] ?? undefined}>
              <image href={`/avatar/${hair.id}.webp`} x={hb[0]} y={hb[1]} width={hb[2]} height={hb[3]} preserveAspectRatio="none" filter={hairFilter} />
            </g>
          </g>
          {/* 귀를 드러내는 머리(생머리·단발·허쉬컷)는 머리 위로 귀를 다시 그린다 */}
          {g === "f" && EARS_SHOWN.has(hair.id) && (
            <image href="/avatar/ears_f.webp" x={base.place[0]} y={base.place[1]} width={base.place[2]} height={base.place[3]} preserveAspectRatio="none" />
          )}
          {hat && (
            <g className="cav-hat">
              <g transform={cap ? capFit : HEAD_FIT}>{hat()}</g>
            </g>
          )}
          {acc && (
            <g className="cav-acc">
              <g transform={ACC_FIT}>
                <circle cx="88" cy="114" r="4.6" fill="#fbe0cf" stroke="#d39a84" strokeWidth="0.6" />
                {acc()}
              </g>
            </g>
          )}
        </g>
        </g>
      </g>
    </svg>
  );
}
