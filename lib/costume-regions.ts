// 의상 지도 — 뽑기 의상을 도시·지역 세트로 묶는다. 세트를 다 모으면 지도의 그 지역이 채워지고 보석 보상.
// 클라이언트(지도 그리기)와 서버(보상 확인)가 같이 쓰는 순수 데이터.

export interface CostumeRegion {
  /** 세트 id(보상 기록 키) */
  id: string
  /** 화면 이름 */
  name: string
  name_zh: string
  /** 지도에서 칠할 성급 행정구역 id(china-map-data) */
  provinces: string[]
  /** 지도 위 표시 위치(viewBox 0 0 360 256) */
  pin: [number, number]
  items: string[]
}

export const COSTUME_REGIONS: CostumeRegion[] = [
  { id: 'beijing', name: '베이징', name_zh: '北京', provinces: ['bj'], pin: [248.9, 98.7], items: ['cos_outfit_xiaofu', 'cos_acc_tanghulu', 'cos_bg_greatwall', 'cos_outfit_opera'] },
  { id: 'tianjin', name: '톈진', name_zh: '天津', provinces: ['tj'], pin: [253.4, 104.1], items: ['cos_acc_mahua'] },
  { id: 'harbin', name: '하얼빈', name_zh: '哈尔滨', provinces: ['hl'], pin: [306.9, 57.4], items: ['cos_outfit_harbin', 'cos_hat_harbin', 'cos_acc_madier', 'cos_bg_harbin'] },
  { id: 'qingdao', name: '칭다오', name_zh: '青岛', provinces: ['sd'], pin: [271.7, 125.5], items: ['cos_outfit_qingdao', 'cos_hat_qingdao'] },
  { id: 'shanghai', name: '상하이', name_zh: '上海', provinces: ['sh'], pin: [277.9, 159.4], items: ['cos_outfit_qipao', 'cos_outfit_shanghai', 'cos_hat_beret', 'cos_hat_waves', 'cos_acc_coffee', 'cos_acc_whiterabbit', 'cos_bg_bund'] },
  { id: 'suzhou', name: '쑤저우', name_zh: '苏州', provinces: ['js'], pin: [273.1, 152], items: ['cos_outfit_suzhou', 'cos_acc_fan'] },
  { id: 'hangzhou', name: '항저우', name_zh: '杭州', provinces: ['zj'], pin: [270.4, 168], items: ['cos_acc_longjing', 'cos_acc_umbrella'] },
  { id: 'wuhan', name: '우한', name_zh: '武汉', provinces: ['hb'], pin: [236.8, 163.9], items: ['cos_acc_reganmian'] },
  { id: 'xian', name: '시안', name_zh: '西安', provinces: ['sn'], pin: [206.1, 137.6], items: ['cos_hat_xian', 'cos_acc_roujiamo'] },
  { id: 'chengdu', name: '청두', name_zh: '成都', provinces: ['sc'], pin: [178.2, 163.3], items: ['cos_outfit_chengdu', 'cos_hat_chengdu', 'cos_acc_mask'] },
  { id: 'chongqing', name: '충칭', name_zh: '重庆', provinces: ['cq'], pin: [192.4, 171.1], items: ['cos_acc_hotpot', 'cos_bg_chongqing'] },
  { id: 'guangzhou', name: '광저우·광둥', name_zh: '广东', provinces: ['gd'], pin: [230.9, 214], items: ['cos_outfit_xiangyun', 'cos_outfit_zhongshan', 'cos_hat_hakka', 'cos_acc_dimsum', 'cos_bg_canton'] },
  { id: 'hongkong', name: '홍콩', name_zh: '香港', provinces: ['hk'], pin: [238.5, 222.5], items: ['cos_outfit_hongkong', 'cos_acc_boluobao'] },
  { id: 'macau', name: '마카오', name_zh: '澳门', provinces: ['mo'], pin: [231.5, 224], items: ['cos_acc_eggtart'] },
  { id: 'guilin', name: '구이린', name_zh: '桂林', provinces: ['gx'], pin: [213.8, 201.1], items: ['cos_bg_guilin'] },
  { id: 'guizhou', name: '구이저우(먀오족)', name_zh: '贵州', provinces: ['gz'], pin: [193.3, 191.9], items: ['cos_outfit_miao', 'cos_hat_miao'] },
  { id: 'yunnan', name: '윈난(다이족)', name_zh: '云南', provinces: ['yn'], pin: [159.4, 214], items: ['cos_outfit_dai'] },
  { id: 'tibet', name: '시짱(장족)', name_zh: '西藏', provinces: ['xz'], pin: [104, 170.5], items: ['cos_outfit_tibetan', 'cos_hat_tibetan'] },
  { id: 'xinjiang', name: '신장(위구르족)', name_zh: '新疆', provinces: ['xj'], pin: [83.8, 71.3], items: ['cos_outfit_atlas', 'cos_hat_doppa'] },
  { id: 'mongol', name: '네이멍구(몽골족)', name_zh: '内蒙古', provinces: ['nm'], pin: [221.7, 92.3], items: ['cos_outfit_mongol', 'cos_hat_mongol'] },
]

/** 지역 세트 보상: 아이템 1개당 15💎 (최소 15) */
export const regionReward = (r: CostumeRegion) => Math.max(15, r.items.length * 15)
/** 지도에 있는 모든 지역을 채우면 추가 보상 */
export const ALL_REGIONS_BONUS = 300
export const ALL_REGIONS_ID = 'all'
