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
  // ── 왕자웨이(王家卫) 컬렉션 ──
  cos_outfit_fanhua: "🎬 왕자웨이 감독의 첫 드라마 《번화(繁花)》(2023)의 1990년대 상하이. 어깨 넓은 더블 수트와 어깨 뽕 들어간 빨간 재킷.",
  cos_outfit_grandmaster: "🎬 왕자웨이 감독 《일대종사(一代宗师)》(2013)의 1930년대 동북 겨울처럼, 털 깃을 단 긴 외투에 매듭단추.",
  cos_outfit_snackbar: "🎬 왕자웨이 감독 《중경삼림(重庆森林)》(1994)의 홍콩 스낵바처럼, 흰 티셔츠에 파란 줄무늬 앞치마.",
  cos_hat_beehive: "🎬 《화양연화》·《2046》이 그린 1960년대에 유행한 높이 부풀린 올림머리(蜂窝头)와 작은 머리핀.",
  cos_acc_thermos: "🎬 《화양연화(花样年华)》(2000)에서 비 오는 밤 좁은 계단을 오르내리며 완탕면을 사 오던 보온통.",
  cos_acc_watch: "🎬 《아비정전(阿飞正传)》(1990)의 명대사 '1960년 4월 16일 오후 3시 1분 전, 너는 나와 함께 있었어' — 그 1분을 재는 손목시계.",
  cos_acc_waterfall: "🎬 《해피 투게더(春光乍泄)》(1997)에서 부에노스아이레스의 방을 밝히던 이구아수 폭포 그림 램프.",
  cos_acc_ticket2046: "🎬 《2046》(2004) — 잃어버린 기억을 찾으러 떠나는 '2046행 열차'의 표.",
  cos_acc_pager: "🎬 왕자웨이 영화가 그린 90년대 홍콩의 밤, 누구나 허리에 차고 다니던 삐삐(BB机).",
  cos_acc_paigu: "🎬 드라마 《번화》 방영 뒤 '繁花同款(번화 따라 먹기)' 바람을 탄 상하이 간식 파이구녠가오(排骨年糕).",
  cos_bg_stairs: "🎬 《화양연화》처럼 비 오는 밤, 가로등 아래 국숫집으로 이어지는 좁은 계단.",
  cos_bg_iguazu: "🎬 《해피 투게더》의 두 사람이 끝내 함께 보러 가고 싶어 했던 이구아수 폭포.",
  cos_bg_huanghelu: "🎬 드라마 《번화》의 무대, 90년대 상하이 식당가 황허루(黄河路)의 밤 네온.",
  // ── 영화·드라마 컬렉션 — 유명 중화권 작품의 시대·장르 분위기를 빌린 옷과 소품 ──
  cos_outfit_hk60: "🎬 왕자웨이 감독 《화양연화(花样年华)》(2000)의 1960년대 홍콩 분위기. 여자는 높은 깃의 꽃무늬 치파오, 남자는 포마드 머리에 어울리는 슬림 수트.",
  cos_outfit_wuxia: "🎬 《와호장룡(卧虎藏龙)》, 진융(金庸) 원작 드라마 《사조영웅전(射雕英雄传)》 같은 무협물의 협객 장포. 깃을 오른쪽으로 여미는 교령(交领)이 특징.",
  cos_outfit_kungfu: "🎬 《엽문(叶问)》·《황비홍(黄飞鸿)》 같은 광둥 쿵후 영화 속 무관(武馆) 제자의 연공복(练功服). 가운데 매듭단추에 허리띠를 질끈.",
  cos_outfit_tangpao: "🎬 드라마 《장안십이시진(长安十二时辰)》, 애니메이션 《장안삼만리(长安三万里)》 속 당나라 장안 사람들의 원령포(圆领袍)와 허리띠 접섭대(蹀躞带).",
  cos_outfit_qinggong: "🎬 《견환전(甄嬛传)》·《연희공략(延禧攻略)》 같은 청 궁중 드라마의 기장(旗装). 남자는 장삼 위에 짧은 마괘(马褂)를 걸쳐요.",
  cos_outfit_minguo: "🎬 5·4 운동을 그린 드라마 《각성연대(觉醒年代)》 속 민국 시대 학생. 남학생의 긴 흰 목도리, 여학생의 연한 하늘색 '文明新装'.",
  cos_hat_douli: "🎬 무협 영화에서 강호를 떠도는 협객이 깊게 눌러쓰는 대나무 삿갓 두립(斗笠).",
  cos_hat_futou: "🎬 당나라 관리·선비가 쓰던 검은 두건 복두(幞头). 뒤로 늘어진 두 띠가 멋이에요.",
  cos_hat_qing: "🎬 청 궁중 드라마에서 비빈들이 쓰는 넓은 머리장식 대랍시(大拉翅). 꽃과 술로 신분을 드러내요.",
  cos_hat_fedora: "🎬 TVB 드라마 《상하이탄(上海滩)》(1980)처럼 1930년대 상하이를 그린 작품 속 신사들의 중절모(礼帽).",
  cos_acc_sword: "🎬 무협물의 상징, 칼집에 든 장검과 붉은 검술(剑穗). 대숲 위를 날며 겨루는 장면이 유명하죠.",
  cos_acc_clapper: "🎬 촬영 첫날 '开机(크랭크인)!' — 홍콩 영화계는 첫 촬영 전에 고사(拜神)를 지내는 전통이 있어요.",
  cos_acc_pineapple: "🎬 왕자웨이 감독 《중경삼림(重庆森林)》(1994)에서 유통기한 5월 1일짜리를 모으던 그 파인애플 통조림(凤梨罐头).",
  cos_acc_milktea: "🎬 홍콩 영화 속 차찬텡(茶餐厅) 장면의 단골, 진하고 부드러운 홍콩식 밀크티(港式奶茶).",
  cos_acc_gaiwan: "🎬 궁중 드라마에서 뚜껑으로 찻잎을 살살 밀어내며 마시는 개완(盖碗) 찻잔.",
  cos_acc_mahjong: "🎬 홍콩 영화와 설 연휴 장면에 빠지지 않는 마작. '发(파)' 패는 '발재(发财)·부자 되기'를 뜻해요.",
  cos_bg_neon: "🎬 비 오는 밤 네온 간판이 번지는 홍콩 거리 — 80·90년대 홍콩 느와르와 왕자웨이 영화의 색감.",
  cos_bg_bamboo: "🎬 《와호장룡》의 대숲 결투처럼 무협 영화가 사랑한 대나무 숲.",
  cos_bg_palace: "🎬 청 궁중 드라마의 무대, 자금성(紫禁城)의 붉은 담과 노란 유리기와.",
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
  // ── 왕자웨이 컬렉션 ──
  // 《번화》 90년대 상하이 — 남: 어깨 넓은 더블 수트 / 여: 어깨 뽕 빨간 재킷
  cos_outfit_fanhua: (g) =>
    g === "m" ? (
      <Robe g="m" fill="#2f2b3a" line="#17151e" collar={null}>
        <path d="M48.6 96 Q59.8 101 71 96 L66 106 L59.8 122 L53.6 106 Z" fill="#f4efe6" />
        <path d="M58.6 100 L61 100 L62 104 L60.6 118 L59.8 120 L59 118 L57.6 104 Z" fill="#9c2a2a" />
        <path d="M48.6 96 L43 106 L53 109 L64 141 M71 96 L76.6 106 L66.6 109 L62 120" fill="none" stroke="#17151e" strokeWidth="0.9" />
        <path d="M48.6 96 L43 106 L53 109 L59.8 122 L53.6 106 Z M71 96 L76.6 106 L66.6 109 L59.8 122 L66 106 Z" fill="#3b3648" />
        {[[66, 126], [74, 126], [66, 134], [74, 134]].map(([x, y]) => (
          <circle key={`${x}${y}`} cx={x} cy={y} r="1.2" fill="#c9c2d6" />
        ))}
        <path d="M80 112 l6 -1" stroke="#f4efe6" strokeWidth="1.4" strokeLinecap="round" />
      </Robe>
    ) : (
      <Robe g="f" fill="#c42b36" line="#7c141c" collar={null}>
        <path d="M14 112 Q20 104 34 102 L36 112 Z M105 112 Q99 104 85 102 L83 112 Z" fill="#a8222c" />
        <path d="M50 99.2 Q59.3 103.4 68.6 99.2 L64.6 110 L59.3 126 L54 110 Z" fill="#1d1a1f" />
        <path d="M50 99.2 L45 108 L54 111 L59.3 126 M68.6 99.2 L73.6 108 L64.6 111 L59.3 126" fill="none" stroke="#7c141c" strokeWidth="0.9" />
        <path d="M54 104 Q59.3 108 64.6 104" stroke="#e9c46a" strokeWidth="1.2" fill="none" />
        <circle cx="59.3" cy="108.6" r="1.6" fill="#e9c46a" />
        {[130, 137].map((y) => (
          <circle key={y} cx="59.3" cy={y} r="1.3" fill="#e9c46a" />
        ))}
      </Robe>
    ),
  // 《일대종사》 1930년대 동북 겨울 — 털 깃 달린 긴 외투
  cos_outfit_grandmaster: (g) => {
    const o = GEO[g];
    const top = g === "m" ? 96 : 99.2;
    return (
      <Robe g={g} fill={g === "m" ? "#1f1c1c" : "#2a2230"} line="#0b0a0a" collar={null}>
        <path d={`M${o.cx} ${top + 4} V141`} stroke="#0b0a0a" strokeWidth="0.9" />
        {[118, 128, 138].map((y) => (
          <Knot key={y} x={o.cx} y={y} c="#5a5050" w={5} />
        ))}
        <path
          d={`M${o.cx - 26} ${top + 4} Q${o.cx - 14} ${top - 4} ${o.cx} ${top} Q${o.cx + 14} ${top - 4} ${o.cx + 26} ${top + 4} Q${o.cx + 24} ${top + 13} ${o.cx + 12} ${top + 15} Q${o.cx} ${top + 9} ${o.cx - 12} ${top + 15} Q${o.cx - 24} ${top + 13} ${o.cx - 26} ${top + 4} Z`}
          fill="#6b5a4a"
          stroke="#3e3328"
          strokeWidth="0.6"
        />
        {[-22, -16, -10, -4, 4, 10, 16, 22].map((d) => (
          <path key={d} d={`M${o.cx + d} ${top + 2 + Math.abs(d) * 0.05} q1 4 0 ${8 - Math.abs(d) * 0.12}`} stroke="#8a7762" strokeWidth="0.8" fill="none" />
        ))}
      </Robe>
    );
  },
  // 《중경삼림》 스낵바 — 흰 티셔츠에 줄무늬 앞치마
  cos_outfit_snackbar: (g) => {
    const o = GEO[g];
    const top = g === "m" ? 96 : 99.2;
    return (
      <Robe g={g} fill="#fbfaf6" line="#b9b2a5" collar={null}>
        <path d={`M${o.cx - 10} ${top} Q${o.cx} ${top + 6} ${o.cx + 10} ${top}`} fill="none" stroke="#b9b2a5" strokeWidth="1.2" />
        <path d={`M${o.cx - 15} ${top + 14} H${o.cx + 15} L${o.cx + 17} 141 H${o.cx - 17} Z`} fill="#2f6db5" />
        <clipPath id={`cav-snk-${g}`}>
          <path d={`M${o.cx - 15} ${top + 14} H${o.cx + 15} L${o.cx + 17} 141 H${o.cx - 17} Z`} />
        </clipPath>
        <g clipPath={`url(#cav-snk-${g})`}>
          {[-12, -6, 0, 6, 12].map((d) => (
            <rect key={d} x={o.cx + d - 1.4} y={top + 14} width="2.8" height="40" fill="#fbfaf6" opacity="0.85" />
          ))}
        </g>
        <path d={`M${o.cx - 15} ${top + 14} L${o.cx - 10} ${top + 2} M${o.cx + 15} ${top + 14} L${o.cx + 10} ${top + 2}`} stroke="#2f6db5" strokeWidth="1.6" />
      </Robe>
    );
  },
  // ── 영화·드라마 컬렉션 ──
  // 60년대 홍콩 — 여: 높은 깃 꽃무늬 치파오 / 남: 흰 셔츠·좁은 넥타이·회색 수트
  cos_outfit_hk60: (g) =>
    g === "f" ? (
      <Robe g="f" fill="#1f5f6b" line="#0f3a42" collar="#1a525c">
        <clipPath id="cav-hk60-f">
          <path d={GEO.f.body} />
        </clipPath>
        <g clipPath="url(#cav-hk60-f)" opacity="0.9">
          {[
            [24, 118], [38, 112], [50, 124], [34, 134], [70, 116], [84, 126], [96, 116], [62, 136], [80, 139], [20, 132],
          ].map(([x, y]) => (
            <g key={`${x}${y}`}>
              <path d={`M${x} ${y - 3.4} L${x + 3.4} ${y} L${x} ${y + 3.4} L${x - 3.4} ${y} Z`} fill="none" stroke="#f3e2c0" strokeWidth="0.8" />
              <circle cx={x} cy={y} r="1" fill="#e98a7a" />
            </g>
          ))}
        </g>
        <path d={GEO.f.slant} fill="none" stroke="#f3e2c0" strokeWidth="1.2" />
        {SLANT_KNOTS.f.map(([x, y]) => (
          <Knot key={x} x={x} y={y} c="#f3e2c0" w={4.6} />
        ))}
        <path d="M49.6 101.4 Q59.3 105 69 101.4 M50.1 92.2 Q59.3 95.4 68.5 92.2" stroke="#f3e2c0" strokeWidth="0.9" fill="none" />
      </Robe>
    ) : (
      <Robe g="m" fill="#8a8f94" line="#55595d" collar={null}>
        <path d="M48.6 96 Q59.8 101 71 96 L67 106 L59.8 141 L52.6 106 Z" fill="#fbfaf6" />
        <path d="M48.6 96 L45 104 L52.6 110 L57 141 M71 96 L74.6 104 L67 110 L62.6 141" fill="#8a8f94" stroke="#55595d" strokeWidth="0.8" />
        <path d="M58.2 101 L61.4 101 L62.4 104 L60.8 130 L59.8 132 L58.8 130 L57.2 104 Z" fill="#2b2f45" />
        <path d="M58 101 L61.6 101 L60.6 104 L59 104 Z" fill="#1c1f30" />
        <path d="M34 120 L42 119" stroke="#fbfaf6" strokeWidth="1.6" strokeLinecap="round" />
      </Robe>
    ),
  // 무협 — 교령(交领) 장포에 허리띠. 남: 먹빛 / 여: 연한 청자색
  cos_outfit_wuxia: (g) => {
    const o = GEO[g];
    const c = g === "m" ? { f: "#5d6b78", l: "#323c45", in: "#eef0ee", belt: "#2a2a2e" } : { f: "#a9c7c3", l: "#5f8481", in: "#fbfbf6", belt: "#6b4d7a" };
    const top = g === "m" ? 96 : 99.2;
    return (
      <Robe g={g} fill={c.f} line={c.l} collar={null}>
        <path d={`M${o.cx - 11} ${top} L${o.cx + 6} ${top + 22} L${o.cx + 2} ${top + 22} L${o.cx - 13} ${top + 3} Z`} fill={c.in} />
        <path d={`M${o.cx + 11} ${top} L${o.cx - 4} ${top + 24}`} stroke={c.in} strokeWidth="3.4" />
        <path d={`M${o.cx + 11} ${top} L${o.cx - 4} ${top + 24}`} stroke={c.l} strokeWidth="0.6" transform="translate(1.6 0)" />
        <rect x="10" y="128" width="100" height="6.5" fill={c.belt} />
        <path d={`M${o.cx + 8} 134.5 l-2 7 M${o.cx + 11} 134.5 l1 7`} stroke={c.belt} strokeWidth="1.6" strokeLinecap="round" />
        <path d={`M${o.cx - 30} 131 h8`} stroke="#e9c46a" strokeWidth="1" />
      </Robe>
    );
  },
  // 쿵후 영화 무관(武馆) 연공복 — 흰 상의, 가운데 검은 매듭단추, 검은 허리띠
  cos_outfit_kungfu: (g) => (
    <Robe g={g} fill="#f7f5ef" line="#a8a294" collar="#f7f5ef" collarLine="#a8a294">
      <path d={`M${GEO[g].cx} ${GEO[g].cb} V141`} stroke="#a8a294" strokeWidth="0.9" />
      {[108, 115, 122].map((y) => (
        <Knot key={y} x={GEO[g].cx} y={y + (g === "f" ? 2 : 0)} c="#26231f" w={6} />
      ))}
      <rect x="10" y="130" width="100" height="6" fill="#26231f" />
      <path d={`M${GEO[g].cx - 6} 136 q-3 3 -2 6 M${GEO[g].cx - 3} 136 q1 3 3 5`} stroke="#26231f" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      <path d={GEO[g].sleeveL} fill="#000" opacity="0.04" />
    </Robe>
  ),
  // 당나라 원령포(圆领袍) — 둥근 깃, 안에 흰 깃, 허리에 접섭대(蹀躞带)
  cos_outfit_tangpao: (g) => {
    const o = GEO[g];
    const top = g === "m" ? 96 : 99.2;
    const c = g === "m" ? { f: "#a8322e", l: "#661b18" } : { f: "#c9862f", l: "#7e5216" };
    return (
      <Robe g={g} fill={c.f} line={c.l} collar={null}>
        <path d={`M${o.cx - 12.6} ${top - 1} Q${o.cx} ${top + 12} ${o.cx + 12.6} ${top - 1}`} fill="none" stroke={c.l} strokeWidth="4.2" />
        <path d={`M${o.cx - 12.6} ${top - 1} Q${o.cx} ${top + 12} ${o.cx + 12.6} ${top - 1}`} fill="none" stroke="#fbf7ee" strokeWidth="1.3" transform="translate(0 -1.6)" />
        <path d={`M${o.cx + 9} ${top + 5} Q${o.cx + 20} ${top + 9} ${o.cx + 22} ${top + 18}`} fill="none" stroke={c.l} strokeWidth="0.8" />
        <circle cx={o.cx + 12.4} cy={top + 3.4} r="1.3" fill="#f0c04a" />
        <rect x="12" y="129" width="96" height="5" fill="#2a1e17" />
        {[24, 38, 52, 66, 80, 94].map((x) => (
          <rect key={x} x={x - 2.4} y="129.6" width="4.8" height="3.8" rx="0.6" fill="#d8b04a" />
        ))}
        {[38, 80].map((x) => (
          <path key={x} d={`M${x} 134 v6`} stroke="#2a1e17" strokeWidth="1" />
        ))}
        <path d="M30 116 q4 -4 8 0 q-4 4 -8 0 M82 116 q4 -4 8 0 q-4 4 -8 0" fill="#f0c04a" opacity="0.55" />
      </Robe>
    );
  },
  // 청 궁중 — 여: 넓은 수 테두리(镶边) 기장(旗装)과 목 수건 / 남: 장삼 위 마괘(马褂)
  cos_outfit_qinggong: (g) =>
    g === "f" ? (
      <Robe g="f" fill="#a6b8de" line="#5d6f9e" collar={null}>
        <path d={GEO.f.slant} fill="none" stroke="#3b4f8c" strokeWidth="5" />
        <path d={GEO.f.slant} fill="none" stroke="#f2d58a" strokeWidth="1" />
        <path d="M8.5 141 C9 134 11 130 14 128 L20 141 Z M110.5 141 C110 134 108 130 105 128 L99 141 Z" fill="#3b4f8c" />
        {[[36, 120], [46, 134], [82, 134]].map(([x, y]) => (
          <Flower key={x} x={x} y={y} c="#e8b7cf" r={2.4} />
        ))}
        <path d="M50 99.2 Q59.3 104 68.6 99.2 L64 112 Q59.3 114 54.6 112 Z" fill="#fbf7f0" stroke="#d6cdbf" strokeWidth="0.6" />
        <path d="M57 112 L55.6 124 M61.6 112 L63 124" stroke="#fbf7f0" strokeWidth="2.2" strokeLinecap="round" />
      </Robe>
    ) : (
      <Robe g="m" fill="#5a3b6e" line="#33203f" collar="#3b2a48">
        <path d="M24 106 Q60 116 96 106 L98 126 Q60 134 22 126 Z" fill="#26222e" stroke="#15121b" strokeWidth="0.7" />
        <path d="M59.8 101 V128" stroke="#15121b" strokeWidth="0.9" />
        {[108, 114, 120, 125].map((y) => (
          <Knot key={y} x={59.8} y={y} c="#d8b04a" w={5} />
        ))}
        <path d="M28 135 Q60 140 92 135" stroke="#8a6aa0" strokeWidth="0.8" fill="none" />
      </Robe>
    ),
  // 민국 시대 학생 — 남: 검은 학생복 + 긴 흰 목도리 / 여: 연한 하늘색 상의(文明新装)
  cos_outfit_minguo: (g) =>
    g === "m" ? (
      <Robe g="m" fill="#2b2d33" line="#141519" collar="#25272c">
        <path d="M59.8 101 V141" stroke="#141519" strokeWidth="0.9" />
        {[110, 118, 126, 134].map((y) => (
          <circle key={y} cx="59.8" cy={y} r="1.2" fill="#c9b37a" />
        ))}
        <path d="M46 96 Q40 104 44 122 L50 141 L56 141 L50 120 Q48 106 52 99 Z" fill="#f4f1ea" stroke="#cfc8ba" strokeWidth="0.6" />
        <path d="M73 96 Q80 100 78 110 L74 120 L69 118 L72 108 Q72 101 68 99 Z" fill="#f4f1ea" stroke="#cfc8ba" strokeWidth="0.6" />
        <path d="M50 141 l1 -3 M53 141 l1 -3" stroke="#cfc8ba" strokeWidth="0.6" />
      </Robe>
    ) : (
      <Robe g="f" fill="#cfe2ef" line="#7f9db3" collar="#c3d8e7">
        <path d={GEO.f.slant} fill="none" stroke="#5c7d96" strokeWidth="1.2" />
        {SLANT_KNOTS.f.map(([x, y]) => (
          <Knot key={x} x={x} y={y} c="#3e5c74" w={4.4} />
        ))}
        <path d="M8.5 141 C9.5 125 12.5 114 20.5 108.6 L25.5 108.6 Q28.8 124 27 141 Z M110.5 141 C109 125 106 114 98 108.6 L93.2 108.6 Q89.8 124 91.6 141 Z" fill="#b9d0e1" />
        <path d="M24 138 Q60 142 96 138" stroke="#7f9db3" strokeWidth="0.8" fill="none" />
      </Robe>
    ),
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
const HAT_CAPS = new Set(["cos_hat_douli", "cos_hat_futou", "cos_hat_qing", "cos_hat_fedora", "cos_hat_doppa", "cos_hat_hakka", "cos_hat_mongol", "cos_hat_tibetan", "cos_hat_harbin", "cos_hat_beret", "cos_hat_qingdao"]);

const HATS: Record<string, () => ReactNode> = {
  // 60년대 높이 부풀린 올림머리(蜂窝头) — 《화양연화》·《2046》 시절 유행
  cos_hat_beehive: () => (
    <g>
      <path d="M38 42 Q32 22 48 15 Q60 9 72 15 Q88 22 82 42 Q72 34 60 35 Q48 34 38 42 Z" fill="#3a2a26" />
      <path d="M44 30 Q48 18 60 16 M58 18 Q70 16 76 28 M50 36 Q56 24 66 22" stroke="#6a4c42" strokeWidth="1.2" fill="none" opacity="0.9" strokeLinecap="round" />
      <path d="M72 36 q6 -2 8 2 q-4 3 -8 -2 Z" fill="#c8322b" />
      <circle cx="74.6" cy="36.6" r="1" fill="#f2d58a" />
    </g>
  ),
  // ── 영화·드라마 컬렉션 ──
  // 무협 대나무 삿갓(斗笠)
  cos_hat_douli: () => (
    <g>
      <path d="M22 44 L60 16 L98 44 Q60 50 22 44 Z" fill="#d6b46e" stroke="#9c7b3b" strokeWidth="0.8" />
      {[32, 42, 52, 68, 78, 88].map((x) => (
        <path key={x} d={`M60 17 L${x} ${45 + (Math.abs(x - 60) < 12 ? 2 : 0)}`} stroke="#b3914f" strokeWidth="0.6" />
      ))}
      <path d="M22 44 Q60 50 98 44" stroke="#8a6a30" strokeWidth="1.4" fill="none" />
      <circle cx="60" cy="16.5" r="2" fill="#8a6a30" />
    </g>
  ),
  // 당나라 복두(幞头) — 검은 두건에 뒤로 늘어진 두 띠
  cos_hat_futou: () => (
    <g>
      <path d="M78 36 Q92 40 94 54 Q88 46 80 42 Z M42 36 Q28 40 26 54 Q32 46 40 42 Z" fill="#1d1b1f" />
      <path d="M38 46 Q37 28 50 24 Q52 16 60 16 Q68 16 70 24 Q83 28 82 46 Q60 42 38 46 Z" fill="#26232a" stroke="#0e0d10" strokeWidth="0.7" />
      <path d="M50 25 Q60 21 70 25" stroke="#3b3741" strokeWidth="1" fill="none" />
      <path d="M38 46 Q60 42 82 46" stroke="#0e0d10" strokeWidth="1.6" fill="none" />
    </g>
  ),
  // 청 궁중 머리장식(大拉翅) — 넓은 검은 판에 꽃과 술
  cos_hat_qing: () => (
    <g transform="translate(60 46) scale(0.9 0.82) translate(-60 -46)">
      <path d="M40 46 L42 34 Q60 30 78 34 L80 46 Z" fill="#1d1b2a" />
      <path d="M24 34 Q22 18 30 14 L90 14 Q98 18 96 34 Q60 28 24 34 Z" fill="#232036" stroke="#0f0d18" strokeWidth="0.8" />
      <path d="M30 18 H90" stroke="#3a3556" strokeWidth="1" />
      <Flower x={60} y={24} c="#e2557a" r={4.2} />
      <Flower x={46} y={25} c="#f2a7c3" r={3} />
      <Flower x={74} y={25} c="#f2a7c3" r={3} />
      <circle cx="36" cy="22" r="1.6" fill="#f2c230" />
      <circle cx="84" cy="22" r="1.6" fill="#f2c230" />
      <path d="M92 32 Q96 40 94 52" stroke="#d9372a" strokeWidth="1.2" fill="none" />
      <path d="M92 52 l2 6 l2 -6" fill="#d9372a" />
    </g>
  ),
  // 1930년대 옛 상하이 영화 속 중절모(礼帽)
  cos_hat_fedora: () => (
    <g>
      <path d="M26 44 Q60 34 94 44 Q96 48 90 48 Q60 42 30 48 Q24 48 26 44 Z" fill="#3a3530" stroke="#1d1a17" strokeWidth="0.7" />
      <path d="M38 44 L40 26 Q50 20 60 25 Q70 20 80 26 L82 44 Q60 40 38 44 Z" fill="#46403a" stroke="#1d1a17" strokeWidth="0.7" />
      <path d="M38.6 39 Q60 35 81.4 39 L81.8 43.6 Q60 39.6 38.2 43.6 Z" fill="#1d1a17" />
      <path d="M52 23.6 Q60 28 68 23.6" stroke="#2a2622" strokeWidth="0.9" fill="none" />
    </g>
  ),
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
  // ── 왕자웨이 컬렉션 ──
  // 《화양연화》 국수 사러 갈 때 드는 보온통
  cos_acc_thermos: () => (
    <g transform="translate(88 104)">
      <path d="M-7 -6 Q-7 -12 0 -12 Q7 -12 7 -6" fill="none" stroke="#5a4a3a" strokeWidth="1.2" />
      <rect x="-8" y="-6" width="16" height="17" rx="3" fill="#d24a3c" />
      <rect x="-8" y="-2" width="16" height="1.6" fill="#f2d58a" />
      <rect x="-8" y="6" width="16" height="1.6" fill="#f2d58a" />
      <Flower x={0} y={2.2} c="#fbf7f0" r={2} />
      <ellipse cx="0" cy="-6" rx="8" ry="1.8" fill="#e8e2d6" />
    </g>
  ),
  // 《아비정전》 '1960년 4월 16일 오후 3시' — 손목시계
  cos_acc_watch: () => (
    <g transform="translate(88 106)">
      <rect x="-3.4" y="-14" width="6.8" height="28" rx="2" fill="#5a3a26" />
      <circle r="8" fill="#e9d7a8" stroke="#a8841a" strokeWidth="1.4" />
      <circle r="6.4" fill="#fbf7ee" />
      {[0, 90, 180, 270].map((a) => (
        <path key={a} d="M0 -5.6 V-4.4" stroke="#3a2a24" strokeWidth="0.8" transform={`rotate(${a})`} />
      ))}
      <path d="M0 0 V-4.6" stroke="#3a2a24" strokeWidth="1" strokeLinecap="round" transform="rotate(-6)" />
      <path d="M0 0 H3.6" stroke="#3a2a24" strokeWidth="1.2" strokeLinecap="round" />
      <circle r="0.8" fill="#c8322b" />
    </g>
  ),
  // 《해피 투게더》 이구아수 폭포 그림 램프
  cos_acc_waterfall: () => (
    <g transform="translate(88 100)">
      <path d="M-9 -12 L9 -12 L11 6 L-11 6 Z" fill="#f4e6b8" stroke="#a8841a" strokeWidth="0.6" />
      <path d="M-8 -6 Q-3 -9 2 -6 Q6 -8 9 -5 L10 2 L-10 2 Z" fill="#5fa86a" opacity="0.8" />
      {[-6, -3, 0, 3, 6].map((x) => (
        <path key={x} d={`M${x} -4 v8`} stroke="#7fc8e8" strokeWidth="1.2" />
      ))}
      <rect x="-1.4" y="6" width="2.8" height="8" fill="#6b4329" />
      <ellipse cx="0" cy="15" rx="6" ry="1.8" fill="#6b4329" />
      <circle cx="0" cy="-12" r="9" fill="#ffe08a" opacity="0.18" />
    </g>
  ),
  // 《2046》 열차표
  cos_acc_ticket2046: () => (
    <g transform="translate(88 104) rotate(-10)">
      <rect x="-13" y="-7" width="26" height="14" rx="1.4" fill="#e9c46a" stroke="#8a6a1a" strokeWidth="0.6" />
      <path d="M5 -7 V7" stroke="#8a6a1a" strokeWidth="0.6" strokeDasharray="1.2 1.2" />
      <text x="-4" y="2.4" textAnchor="middle" fontSize="7" fontWeight="800" fill="#7a1d1d" fontFamily="sans-serif">
        2046
      </text>
      <path d="M8 -3 h3 M8 0 h3 M8 3 h3" stroke="#7a1d1d" strokeWidth="0.7" />
    </g>
  ),
  // 90년대 홍콩의 삐삐(BB机)
  cos_acc_pager: () => (
    <g transform="translate(88 104)">
      <rect x="-9" y="-6" width="18" height="12" rx="2.4" fill="#2a2a30" />
      <rect x="-6.6" y="-3.6" width="13.2" height="5" rx="0.6" fill="#a8d8a0" />
      <text x="0" y="0.4" textAnchor="middle" fontSize="3.4" fontWeight="700" fill="#2a4a2a" fontFamily="monospace">
        CALL ME
      </text>
      <circle cx="5" cy="3.8" r="0.9" fill="#c8322b" />
    </g>
  ),
  // 《번화》 상하이 파이구녠가오(排骨年糕)
  cos_acc_paigu: () => (
    <g transform="translate(88 110)">
      <ellipse cx="0" cy="2" rx="13" ry="4" fill="#fbfaf6" stroke="#9fb3cf" strokeWidth="0.6" />
      <path d="M-8 -2 Q-6 -8 2 -7 Q9 -6 8 0 Q2 2 -8 -2 Z" fill="#a8641f" />
      <path d="M-4 -5 Q0 -6 4 -4" stroke="#7a4410" strokeWidth="0.7" fill="none" />
      {[-6, -1, 4].map((x) => (
        <rect key={x} x={x - 2} y="-1" width="5" height="3" rx="1" fill="#f4ecd6" stroke="#d9cfb4" strokeWidth="0.4" />
      ))}
      <path d="M9 -8 L14 -14 M10 -7 L16 -12" stroke="#8a5a3b" strokeWidth="0.8" />
    </g>
  ),
  // ── 영화·드라마 컬렉션 ──
  // 협객의 장검 — 칼집에 든 검과 붉은 술
  cos_acc_sword: () => (
    <g>
      <path d="M86 122 L100 56" stroke="#3a2a24" strokeWidth="3.6" strokeLinecap="round" />
      <path d="M86 122 L100 56" stroke="#7a5236" strokeWidth="2" strokeLinecap="round" />
      <path d="M95.6 76 L102.6 77.6" stroke="#d8b04a" strokeWidth="1.2" />
      <path d="M90 104 L97 105.6" stroke="#d8b04a" strokeWidth="1.2" />
      <path d="M84 120 L91 121.6" stroke="#d8b04a" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M85 126 Q80 132 82 140 M86 126 Q85 134 88 140" stroke="#c8322b" strokeWidth="1.4" fill="none" strokeLinecap="round" />
    </g>
  ),
  // 영화 촬영장 슬레이트 — '开机'(크랭크인)
  cos_acc_clapper: () => (
    <g transform="translate(88 104) rotate(-8)">
      <rect x="-13" y="-6" width="26" height="17" rx="1.2" fill="#1f1f22" />
      <path d="M-13 -6 L13 -6 L13 -11 L-13 -11 Z" fill="#fbfaf6" transform="rotate(-12 -13 -6)" />
      {[-9, -3, 3, 9].map((x) => (
        <path key={x} d={`M${x} -11 l4 0 l-3 5 l-4 0 Z`} fill="#1f1f22" transform="rotate(-12 -13 -6)" />
      ))}
      <path d="M-13 -0.6 H13" stroke="#fbfaf6" strokeWidth="0.5" />
      <text x="0" y="8.4" textAnchor="middle" fontSize="6.4" fontWeight="800" fill="#fbfaf6" fontFamily="sans-serif">
        开机
      </text>
    </g>
  ),
  // 파인애플 통조림(凤梨罐头)
  cos_acc_pineapple: () => (
    <g transform="translate(88 104)">
      <rect x="-8" y="-9" width="16" height="18" rx="1.6" fill="#c9ced3" />
      <rect x="-8" y="-6" width="16" height="12" fill="#f2c230" />
      <ellipse cx="0" cy="-9" rx="8" ry="2" fill="#e3e7ea" stroke="#a9afb5" strokeWidth="0.5" />
      <path d="M-1 -4 Q0 -6 1 -4 Q4 -2 2 3 Q0 5 -2 3 Q-4 -2 -1 -4 Z" fill="#e08a2a" />
      <path d="M0 -4 l-2 -2 M0 -4 l2 -2 M0 -4 v-2" stroke="#4f9a4a" strokeWidth="0.9" />
      <text x="0" y="5.8" textAnchor="middle" fontSize="2.6" fontWeight="700" fill="#8a3a12" fontFamily="sans-serif">
        5.1
      </text>
    </g>
  ),
  // 홍콩 차찬텡 밀크티(港式奶茶)
  cos_acc_milktea: () => (
    <g transform="translate(88 108)">
      <path d="M-8 -6 L8 -6 L6.6 8 Q0 10 -6.6 8 Z" fill="#fbfaf6" stroke="#c9c2b6" strokeWidth="0.6" />
      <path d="M8 -3 Q13 -2 12 3 Q11 6 7 5" fill="none" stroke="#c9c2b6" strokeWidth="1.4" />
      <ellipse cx="0" cy="-6" rx="8" ry="2" fill="#c08a5a" />
      <path d="M-7.4 -1 H7.4" stroke="#2f7d5a" strokeWidth="1.2" />
      <path d="M-3 -10 q-1.6 -3 0 -5 M2 -10 q-1.6 -3 0 -5" stroke="#c9c2b6" strokeWidth="0.7" fill="none" />
    </g>
  ),
  // 궁중 드라마의 개완(盖碗) 찻잔
  cos_acc_gaiwan: () => (
    <g transform="translate(88 108)">
      <ellipse cx="0" cy="7" rx="11" ry="2.6" fill="#f4f1ea" stroke="#9fb3cf" strokeWidth="0.6" />
      <path d="M-8 -1 Q-7 7 0 7 Q7 7 8 -1 Z" fill="#fbfaf6" stroke="#9fb3cf" strokeWidth="0.6" />
      <path d="M-9 -1 Q0 -7 9 -1 Q0 1 -9 -1 Z" fill="#fbfaf6" stroke="#9fb3cf" strokeWidth="0.6" />
      <circle cx="0" cy="-4.6" r="1.4" fill="#fbfaf6" stroke="#9fb3cf" strokeWidth="0.6" />
      <path d="M-4 3 q2 -2 4 0 q2 2 4 0" stroke="#2f5fb3" strokeWidth="0.8" fill="none" />
    </g>
  ),
  // 마작패 — 发(파) 패
  cos_acc_mahjong: () => (
    <g transform="translate(88 104) rotate(6)">
      <rect x="-7" y="-10" width="14" height="19" rx="2" fill="#2f8a5a" />
      <rect x="-7" y="-10" width="14" height="16.4" rx="2" fill="#fbf7ee" stroke="#cfc6b3" strokeWidth="0.6" />
      <text x="0" y="1.6" textAnchor="middle" fontSize="10" fontWeight="800" fill="#2f8a5a" fontFamily="serif">
        发
      </text>
    </g>
  ),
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
  // ── 왕자웨이 컬렉션 ──
  // 《화양연화》 비 오는 밤, 국숫집으로 가는 좁은 계단과 가로등
  cos_bg_stairs: () => (
    <g>
      <rect width="120" height="140" fill="#2a1e1c" />
      <rect x="0" y="0" width="34" height="140" fill="#4a2e26" />
      <rect x="86" y="0" width="34" height="140" fill="#3a2520" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <rect key={i} x={34} y={70 + i * 10} width="52" height="10" fill={i % 2 ? "#5a3a2e" : "#4e3228"} />
      ))}
      <path d="M8 10 V60 M8 10 h10" stroke="#1a1210" strokeWidth="1.6" />
      <circle cx="18" cy="14" r="3" fill="#ffd27a" />
      <circle cx="18" cy="14" r="16" fill="#ffd27a" opacity="0.18" />
      <rect x="92" y="22" width="20" height="14" fill="#7a2a24" />
      <text x="102" y="32.6" textAnchor="middle" fontSize="8" fontWeight="800" fill="#ffd27a" fontFamily="serif">
        麵
      </text>
      {[40, 52, 64, 76, 46, 70].map((x, i) => (
        <path key={i} d={`M${x} ${10 + i * 9} l-2 7`} stroke="#c9b6a0" strokeWidth="0.5" opacity="0.5" />
      ))}
    </g>
  ),
  // 《해피 투게더》 이구아수 폭포
  cos_bg_iguazu: () => (
    <g>
      <rect width="120" height="140" fill="#cfe6e0" />
      <path d="M0 40 Q30 30 60 38 Q90 30 120 40 V64 H0 Z" fill="#4f8a50" />
      {Array.from({ length: 14 }, (_, i) => (
        <rect key={i} x={2 + i * 8.6} y="56" width="5" height="60" fill="#f4fbfd" opacity={0.75 + (i % 3) * 0.08} />
      ))}
      <rect y="110" width="120" height="30" fill="#8fc4cf" />
      <ellipse cx="60" cy="112" rx="70" ry="10" fill="#fbfdfe" opacity="0.7" />
      <path d="M10 30 Q60 4 110 30" stroke="#f2a7c3" strokeWidth="1.2" fill="none" opacity="0.6" />
    </g>
  ),
  // 《번화》 90년대 상하이 황허루(黄河路) 밤거리
  cos_bg_huanghelu: () => (
    <g>
      <rect width="120" height="140" fill="#2b1420" />
      {[6, 34, 62, 90].map((x, i) => (
        <rect key={x} x={x} y={40 + (i % 2) * 10} width="26" height="100" fill={i % 2 ? "#3a1c2a" : "#331826"} />
      ))}
      <rect x="2" y="8" width="16" height="44" rx="2" fill="none" stroke="#ffd25a" strokeWidth="1.1" />
      <text x="10" y="20" textAnchor="middle" fontSize="9" fontWeight="800" fill="#ffd25a" fontFamily="serif">
        黄
      </text>
      <text x="10" y="32" textAnchor="middle" fontSize="9" fontWeight="800" fill="#ffd25a" fontFamily="serif">
        河
      </text>
      <text x="10" y="44" textAnchor="middle" fontSize="9" fontWeight="800" fill="#ffd25a" fontFamily="serif">
        路
      </text>
      {[12, 40, 68, 96].map((x) => (
        <g key={x}>
          {[52, 64, 76, 88].map((y) => (
            <rect key={y} x={x} y={y} width="14" height="6" fill={(x + y) % 3 ? "#ff6a7a" : "#ffb547"} opacity="0.85" />
          ))}
        </g>
      ))}
      <rect y="124" width="120" height="16" fill="#1d0e16" />
    </g>
  ),
  // ── 영화·드라마 컬렉션 ──
  // 홍콩 네온 거리 — 비 오는 밤, 세로 간판
  cos_bg_neon: () => (
    <g>
      <rect width="120" height="140" fill="#14121f" />
      <rect x="0" y="0" width="22" height="140" fill="#1d1a2c" />
      <rect x="98" y="0" width="22" height="140" fill="#1d1a2c" />
      {[
        { x: 4, y: 10, t: "茶", c: "#ff4f7a" },
        { x: 4, y: 26, t: "餐", c: "#ff4f7a" },
        { x: 4, y: 42, t: "廳", c: "#ff4f7a" },
        { x: 102, y: 18, t: "大", c: "#4fe3ff" },
        { x: 102, y: 34, t: "押", c: "#4fe3ff" },
      ].map((s) => (
        <g key={`${s.x}${s.y}`}>
          <rect x={s.x} y={s.y} width="14" height="15" rx="1.5" fill="none" stroke={s.c} strokeWidth="1" opacity="0.9" />
          <text x={s.x + 7} y={s.y + 11.4} textAnchor="middle" fontSize="10" fontWeight="800" fill={s.c} fontFamily="sans-serif">
            {s.t}
          </text>
        </g>
      ))}
      <path d="M30 20 H90" stroke="#ffb547" strokeWidth="1.4" opacity="0.7" />
      <path d="M36 14 H84" stroke="#ff4f7a" strokeWidth="1" opacity="0.5" />
      {[12, 30, 46, 64, 80, 96, 110, 24, 56, 88].map((x, i) => (
        <path key={i} d={`M${x} ${8 + ((i * 23) % 90)} l-2 7`} stroke="#9fb6ff" strokeWidth="0.6" opacity="0.5" />
      ))}
      <rect y="124" width="120" height="16" fill="#221d33" />
      <path d="M0 126 H120" stroke="#ff4f7a" strokeWidth="0.6" opacity="0.4" />
    </g>
  ),
  // 대나무 숲 — 무협 영화의 대숲 결투 장면
  cos_bg_bamboo: () => (
    <g>
      <rect width="120" height="140" fill="#dcebd3" />
      {[
        [8, 3.4, "#7fae6a"], [22, 2.6, "#9cc386"], [96, 3, "#7fae6a"], [110, 3.6, "#6a9a57"], [36, 2, "#b3d19e"], [84, 2.2, "#b3d19e"],
      ].map(([x, w, c]) => (
        <g key={String(x)}>
          <rect x={Number(x) - Number(w) / 2} y="0" width={Number(w)} height="140" fill={String(c)} />
          {[22, 50, 78, 106].map((y) => (
            <path key={y} d={`M${Number(x) - Number(w) / 2 - 0.4} ${y + (Number(x) % 7)} h${Number(w) + 0.8}`} stroke="#4f7d40" strokeWidth="0.8" />
          ))}
          <path d={`M${x} ${30 + (Number(x) % 9)} q8 -4 14 -2 q-8 2 -14 2 M${x} ${60 + (Number(x) % 5)} q-8 -4 -14 -2 q8 2 14 2`} fill="#5f9150" />
        </g>
      ))}
      <rect y="128" width="120" height="12" fill="#b9d3a5" />
    </g>
  ),
  // 자금성 붉은 담과 노란 유리기와 — 궁중 드라마
  cos_bg_palace: () => (
    <g>
      <rect width="120" height="140" fill="#cfe3f2" />
      <path d="M0 70 L120 70 L120 140 L0 140 Z" fill="#a8322e" />
      <path d="M-4 70 L124 70 L118 60 L2 60 Z" fill="#e6b53a" stroke="#a87a16" strokeWidth="0.6" />
      {Array.from({ length: 16 }, (_, i) => (
        <path key={i} d={`M${2 + i * 7.6} 61 v8.6`} stroke="#c99a26" strokeWidth="0.8" />
      ))}
      <path d="M0 70 H120" stroke="#6e1d1a" strokeWidth="1.2" />
      <path d="M86 40 Q100 30 116 36 L118 26 Q100 20 84 30 Z" fill="#e6b53a" opacity="0.85" />
      <path d="M90 40 V58 M112 36 V58" stroke="#8a2a24" strokeWidth="2.4" />
      <path d="M0 132 H120" stroke="#8a2a24" strokeWidth="1" opacity="0.6" />
    </g>
  ),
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
  bare = false,
}: {
  looks: AvatarLooks;
  size?: number;
  animated?: boolean;
  title?: string;
  /** 배경 없이(거리 산책 등 다른 장면 위에 얹을 때) */
  bare?: boolean;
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
        {!bare && bg()}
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
