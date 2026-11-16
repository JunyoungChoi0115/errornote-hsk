-- 의상·소품 4차: 왕자웨이(王家卫) 컬렉션 13종
insert into public.reward_items (code, category, slot, name_ko, name_zh, rarity, icon, sort_order, in_pool) values
  ('cos_outfit_fanhua',       'costume', 'outfit', '90년대 상하이 수트·재킷', '繁花九十年代西装', 'epic',   '🌹', 150, true),
  ('cos_outfit_grandmaster',  'costume', 'outfit', '털 깃 긴 외투',           '毛领长大衣',       'rare',   '🧥', 151, true),
  ('cos_outfit_snackbar',     'costume', 'outfit', '홍콩 스낵바 앞치마',      '快餐店围裙',       'common', '🍟', 152, true),
  ('cos_hat_beehive',         'costume', 'hat',    '60년대 올림머리',         '蜂窝头',           'rare',   '💇', 250, true),
  ('cos_acc_thermos',         'costume', 'acc',    '완탕면 보온통',           '保温壶',           'rare',   '🍜', 350, true),
  ('cos_acc_watch',           'costume', 'acc',    '오후 3시의 손목시계',     '手表',             'rare',   '⌚', 351, true),
  ('cos_acc_waterfall',       'costume', 'acc',    '이구아수 폭포 램프',      '瀑布灯',           'epic',   '💡', 352, true),
  ('cos_acc_ticket2046',      'costume', 'acc',    '2046행 열차표',           '2046车票',         'rare',   '🎫', 353, true),
  ('cos_acc_pager',           'costume', 'acc',    '90년대 삐삐',             'BB机',             'common', '📟', 354, true),
  ('cos_acc_paigu',           'costume', 'acc',    '파이구녠가오',            '排骨年糕',         'common', '🍖', 355, true),
  ('cos_bg_stairs',           'costume', 'bg',     '비 오는 밤 국숫집 계단',  '面档楼梯',         'epic',   '🌧️', 450, true),
  ('cos_bg_iguazu',           'costume', 'bg',     '이구아수 폭포',           '伊瓜苏瀑布',       'rare',   '🌊', 451, true),
  ('cos_bg_huanghelu',        'costume', 'bg',     '90년대 황허루 밤거리',    '黄河路',           'rare',   '🏙️', 452, true)
on conflict (code) do nothing;
