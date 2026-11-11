-- 도시 의상·모자·소품 추가 (2차)
insert into public.reward_items (code, category, slot, name_ko, name_zh, rarity, icon, sort_order, in_pool) values
  ('cos_outfit_shanghai', 'costume', 'outfit', '상하이 트렌치코트',  '海派风衣',     'rare',   '🧥', 123, true),
  ('cos_outfit_hongkong', 'costume', 'outfit', '홍콩 港风 레트로',   '港风复古',     'rare',   '🌃', 124, true),
  ('cos_outfit_qingdao',  'costume', 'outfit', '칭다오 줄무늬 해혼삼','海魂衫',      'common', '⚓', 125, true),
  ('cos_outfit_suzhou',   'costume', 'outfit', '쑤저우 자수 옷',     '苏绣上衣',     'epic',   '🪡', 126, true),
  ('cos_hat_beret',       'costume', 'hat',    '상하이 베레모',      '贝雷帽',       'common', '🎨', 223, true),
  ('cos_hat_qingdao',     'costume', 'hat',    '칭다오 선원 모자',   '水手帽',       'common', '⛵', 224, true),
  ('cos_acc_reganmian',   'costume', 'acc',    '우한 러간몐',        '热干面',       'common', '🍜', 327, true),
  ('cos_acc_boluobao',    'costume', 'acc',    '홍콩 보로바오',      '菠萝包',       'common', '🍞', 328, true),
  ('cos_acc_mahua',       'costume', 'acc',    '톈진 마화',          '天津麻花',     'common', '🥨', 329, true),
  ('cos_acc_whiterabbit', 'costume', 'acc',    '상하이 다바이투 사탕','大白兔奶糖',  'rare',   '🍬', 330, true),
  ('cos_acc_madier',      'costume', 'acc',    '하얼빈 마뎨얼 아이스바','马迭尔冰棍','rare',   '🍦', 331, true)
on conflict (code) do nothing;
