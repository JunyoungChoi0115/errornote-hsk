-- 현대 중국 도시를 대표하는 의상·모자·소품·배경 (뽑기 풀에 추가)
insert into public.reward_items (code, category, slot, name_ko, name_zh, rarity, icon, sort_order, in_pool) values
  ('cos_outfit_xiaofu',  'costume', 'outfit', '베이징 교복 운동복', '校服',         'common', '🎒', 120, true),
  ('cos_outfit_harbin',  'costume', 'outfit', '하얼빈 롱패딩',      '哈尔滨羽绒服', 'rare',   '🧊', 121, true),
  ('cos_outfit_chengdu', 'costume', 'outfit', '청두 판다 후드티',   '成都熊猫卫衣', 'rare',   '🐼', 122, true),
  ('cos_hat_harbin',     'costume', 'hat',    '하얼빈 귀달이 털모자','雷锋帽',      'common', '🧢', 220, true),
  ('cos_hat_chengdu',    'costume', 'hat',    '청두 판다 머리띠',   '熊猫发箍',     'common', '🐼', 221, true),
  ('cos_hat_xian',       'costume', 'hat',    '시안 당나라풍 꽃장식','唐风花冠',    'epic',   '🌺', 222, true),
  ('cos_acc_tanghulu',   'costume', 'acc',    '베이징 탕후루',      '冰糖葫芦',     'common', '🍡', 320, true),
  ('cos_acc_coffee',     'costume', 'acc',    '상하이 테이크아웃 커피','上海咖啡',  'common', '☕', 321, true),
  ('cos_acc_hotpot',     'costume', 'acc',    '충칭 훠궈',          '重庆火锅',     'rare',   '🍲', 322, true),
  ('cos_acc_roujiamo',   'costume', 'acc',    '시안 러우자모',      '肉夹馍',       'common', '🥙', 323, true),
  ('cos_acc_longjing',   'costume', 'acc',    '항저우 룽징차',      '西湖龙井',     'rare',   '🍵', 324, true),
  ('cos_acc_phone',      'costume', 'acc',    '선전 QR 결제 휴대폰','扫码支付',     'rare',   '📱', 325, true),
  ('cos_acc_eggtart',    'costume', 'acc',    '마카오 에그타르트',  '葡式蛋挞',     'common', '🥧', 326, true),
  ('cos_bg_chongqing',   'costume', 'bg',     '충칭 훙야둥 야경',   '洪崖洞夜景',   'epic',   '🌃', 420, true),
  ('cos_bg_harbin',      'costume', 'bg',     '하얼빈 얼음 성',     '冰雪大世界',   'epic',   '🏰', 421, true)
on conflict (code) do nothing;
