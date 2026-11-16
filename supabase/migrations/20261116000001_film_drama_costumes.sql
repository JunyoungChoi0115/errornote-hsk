-- 의상·소품 3차: 중화권 영화·드라마 컬렉션 (시대·장르 분위기를 빌린 옷·모자·소품·배경 19종)
insert into public.reward_items (code, category, slot, name_ko, name_zh, rarity, icon, sort_order, in_pool) values
  ('cos_outfit_hk60',     'costume', 'outfit', '60년대 홍콩 치파오·수트', '六十年代港风旗袍', 'epic',   '🎞️', 140, true),
  ('cos_outfit_wuxia',    'costume', 'outfit', '무협 협객 장포',          '武侠长袍',         'rare',   '⚔️', 141, true),
  ('cos_outfit_kungfu',   'costume', 'outfit', '쿵후 무관 연공복',        '武馆练功服',       'common', '🥋', 142, true),
  ('cos_outfit_tangpao',  'costume', 'outfit', '당나라 원령포',           '唐制圆领袍',       'rare',   '🏯', 143, true),
  ('cos_outfit_qinggong', 'costume', 'outfit', '청 궁중 기장·마괘',       '清宫旗装',         'epic',   '👑', 144, true),
  ('cos_outfit_minguo',   'costume', 'outfit', '민국 시대 학생복',        '民国学生装',       'common', '📚', 145, true),
  ('cos_hat_douli',       'costume', 'hat',    '무협 대나무 삿갓',        '斗笠',             'common', '🎋', 240, true),
  ('cos_hat_futou',       'costume', 'hat',    '당나라 복두',             '幞头',             'rare',   '🎓', 241, true),
  ('cos_hat_qing',        'costume', 'hat',    '청 궁중 머리장식',        '大拉翅',           'epic',   '💐', 242, true),
  ('cos_hat_fedora',      'costume', 'hat',    '옛 상하이 중절모',        '礼帽',             'common', '🎩', 243, true),
  ('cos_acc_sword',       'costume', 'acc',    '협객의 장검',             '长剑',             'rare',   '🗡️', 340, true),
  ('cos_acc_clapper',     'costume', 'acc',    '영화 슬레이트',           '场记板',           'common', '🎬', 341, true),
  ('cos_acc_pineapple',   'costume', 'acc',    '파인애플 통조림',         '凤梨罐头',         'rare',   '🍍', 342, true),
  ('cos_acc_milktea',     'costume', 'acc',    '홍콩식 밀크티',           '港式奶茶',         'common', '☕', 343, true),
  ('cos_acc_gaiwan',      'costume', 'acc',    '개완 찻잔',               '盖碗',             'common', '🍵', 344, true),
  ('cos_acc_mahjong',     'costume', 'acc',    '마작패',                  '麻将',             'common', '🀄', 345, true),
  ('cos_bg_neon',         'costume', 'bg',     '홍콩 네온 거리',          '香港霓虹街',       'epic',   '🌆', 440, true),
  ('cos_bg_bamboo',       'costume', 'bg',     '무협 대나무 숲',          '竹林',             'rare',   '🎍', 441, true),
  ('cos_bg_palace',       'costume', 'bg',     '자금성 붉은 담',          '紫禁城红墙',       'rare',   '🏮', 442, true)
on conflict (code) do nothing;
