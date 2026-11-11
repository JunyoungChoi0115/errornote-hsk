-- 아바타 의상에서 명나라식 한푸·조선족 치마저고리를 뺀다(요청에 따라): 뽑기에서 제외, 보유·착용 기록도 정리
update public.reward_items set in_pool = false where code in ('cos_outfit_hanfu', 'cos_outfit_korean');
update public.avatar_looks set outfit = null where outfit in ('cos_outfit_hanfu', 'cos_outfit_korean');
delete from public.reward_inventory
  where item_id in (select id from public.reward_items where code in ('cos_outfit_hanfu', 'cos_outfit_korean'));
