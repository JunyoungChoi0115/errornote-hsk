-- ============================================================================
-- 뽑기 → 아바타 꾸미기(중국풍 의상) 뽑기
--  1) pull_gacha 수정: RETURNS TABLE 의 출력 열(activity_coins·rarity)과 테이블 열 이름이 겹쳐
--     "column reference is ambiguous" 로 매번 실패하던 문제를 열을 한정해 고친다. + in_pool 만 뽑는다.
--  2) reward_items: category 'costume', slot(hat/outfit/acc/bg), in_pool(뽑기 대상 여부) 추가
--     예전 12종(효과음·테마·이모지 아바타·스티커)은 보유 기록은 남기고 뽑기에서만 뺀다.
--  3) 중국풍 의상 28종 — 지역(상하이·광둥·베이징·쓰촨)·소수민족(묘·장·몽골·다이·위구르·조선족) 전통 의상
--  4) avatar_looks: 학생이 지금 입힌 슬롯별 아이템(서버만 쓴다, 본인만 읽는다)
-- ============================================================================

alter table public.reward_items drop constraint if exists reward_items_category_check;
alter table public.reward_items add constraint reward_items_category_check
  check (category = any (array['sound_pack', 'theme', 'avatar', 'sticker', 'costume']));
alter table public.reward_items add column if not exists slot text
  check (slot is null or slot in ('hat', 'outfit', 'acc', 'bg'));
alter table public.reward_items add column if not exists in_pool boolean not null default true;

update public.reward_items set in_pool = false where category <> 'costume';

insert into public.reward_items (code, category, slot, name_ko, name_zh, rarity, icon, sort_order) values
  -- 옷
  ('cos_outfit_hanfu',     'costume', 'outfit', '명나라식 한푸',       '明制汉服',   'common', '👘', 100),
  ('cos_outfit_tangzhuang','costume', 'outfit', '탕좡(당장)',          '唐装',       'common', '🧧', 101),
  ('cos_outfit_zhongshan', 'costume', 'outfit', '중산복',              '中山装',     'common', '🧥', 102),
  ('cos_outfit_qipao',     'costume', 'outfit', '상하이 치파오',       '海派旗袍',   'rare',   '🌸', 103),
  ('cos_outfit_xiangyun',  'costume', 'outfit', '광둥 샹윈사 셔츠',    '广东香云纱', 'rare',   '🍵', 104),
  ('cos_outfit_tibetan',   'costume', 'outfit', '장족 장포',           '藏袍',       'rare',   '🏔️', 105),
  ('cos_outfit_mongol',    'costume', 'outfit', '몽골족 델',           '蒙古袍',     'rare',   '🐎', 106),
  ('cos_outfit_dai',       'costume', 'outfit', '다이족 통치마',       '傣族筒裙',   'rare',   '🌴', 107),
  ('cos_outfit_atlas',     'costume', 'outfit', '위구르족 아틀라스 옷','艾德莱斯',   'rare',   '🌈', 108),
  ('cos_outfit_korean',    'costume', 'outfit', '조선족 치마저고리',   '朝鲜族长裙', 'rare',   '🎎', 109),
  ('cos_outfit_miao',      'costume', 'outfit', '묘족 성장(盛装)',     '苗族盛装',   'epic',   '💠', 110),
  ('cos_outfit_opera',     'costume', 'outfit', '경극 의상',           '京剧戏服',   'epic',   '🎭', 111),
  -- 머리
  ('cos_hat_bun',          'costume', 'hat',    '비녀 올림머리',       '发髻发簪',   'common', '🥢', 200),
  ('cos_hat_waves',        'costume', 'hat',    '옛 상하이 웨이브',    '老上海卷发', 'common', '💇', 201),
  ('cos_hat_doppa',        'costume', 'hat',    '위구르 도파(꽃모자)', '花帽',       'common', '🧢', 202),
  ('cos_hat_hakka',        'costume', 'hat',    '객가 양모(凉帽)',     '客家凉帽',   'common', '👒', 203),
  ('cos_hat_mongol',       'costume', 'hat',    '몽골족 털모자',       '蒙古帽',     'rare',   '🎩', 204),
  ('cos_hat_tibetan',      'costume', 'hat',    '장족 금테 모자',      '藏族金花帽', 'rare',   '👑', 205),
  ('cos_hat_miao',         'costume', 'hat',    '묘족 은관',           '苗族银冠',   'epic',   '🌙', 206),
  -- 소품
  ('cos_acc_fan',          'costume', 'acc',    '접부채',              '折扇',       'common', '🪭', 300),
  ('cos_acc_bubbletea',    'costume', 'acc',    '버블티',              '珍珠奶茶',   'common', '🧋', 301),
  ('cos_acc_lantern',      'costume', 'acc',    '홍등롱',              '红灯笼',     'common', '🏮', 302),
  ('cos_acc_dimsum',       'costume', 'acc',    '광둥 딤섬 찜기',      '早茶蒸笼',   'rare',   '🥟', 303),
  ('cos_acc_umbrella',     'costume', 'acc',    '유지우산',            '油纸伞',     'rare',   '☂️', 304),
  ('cos_acc_mask',         'costume', 'acc',    '쓰촨 변검 가면',      '川剧脸谱',   'epic',   '👺', 305),
  -- 배경
  ('cos_bg_greatwall',     'costume', 'bg',     '만리장성',            '长城',       'common', '🧱', 400),
  ('cos_bg_guilin',        'costume', 'bg',     '구이린 산수',         '桂林山水',   'common', '⛰️', 401),
  ('cos_bg_bund',          'costume', 'bg',     '상하이 와이탄 야경',  '外滩夜景',   'rare',   '🌃', 402),
  ('cos_bg_canton',        'costume', 'bg',     '광저우 캔톤타워',     '广州塔',     'rare',   '🗼', 403)
on conflict (code) do nothing;

create table if not exists public.avatar_looks (
  student_id  uuid primary key references public.profiles(id) on delete cascade,
  hat         text,
  outfit      text,
  acc         text,
  bg          text,
  updated_at  timestamptz not null default now()
);
alter table public.avatar_looks enable row level security;
drop policy if exists avatar_looks_student_select on public.avatar_looks;
create policy avatar_looks_student_select on public.avatar_looks for select using (student_id = auth.uid());

create or replace function public.pull_gacha(p_student_id uuid, p_cost integer)
 returns table(item_code text, item_id uuid, rarity text, is_duplicate boolean, activity_coins integer)
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  v_coins        int;
  v_item_id      uuid;
  v_item_code    text;
  v_rarity       text;
  v_dup          boolean := false;
  v_refund       int;
begin
  if auth.uid() is not null and auth.uid() <> p_student_id then
    raise exception 'permission denied: cannot pull gacha for another user';
  end if;
  if p_cost is null or p_cost <= 0 then
    raise exception 'invalid gacha cost: %', p_cost;
  end if;

  select gs.activity_coins into v_coins
    from public.gamification_stats gs
    where gs.student_id = p_student_id
    for update;

  if v_coins is null then
    raise exception 'no gamification_stats row for student';
  end if;
  if v_coins < p_cost then
    raise exception 'insufficient activity_coins: have %, need %', v_coins, p_cost;
  end if;

  select wi.id, wi.code, wi.r
    into v_item_id, v_item_code, v_rarity
    from (
      select ri.id, ri.code, ri.rarity as r,
             case ri.rarity when 'common' then 70 when 'rare' then 25 when 'epic' then 5 else 1 end as w
        from public.reward_items ri
        where ri.in_pool
    ) wi
    order by power(random(), 1.0 / wi.w) desc
    limit 1;

  if v_item_id is null then
    raise exception 'no reward_items available';
  end if;

  v_coins := v_coins - p_cost;

  insert into public.reward_inventory (student_id, item_id)
  values (p_student_id, v_item_id)
  on conflict (student_id, item_id) do nothing;

  if not found then
    v_dup := true;
    v_refund := p_cost / 2;
    v_coins := v_coins + v_refund;
  end if;

  update public.gamification_stats gs
    set activity_coins = v_coins,
        updated_at = now()
    where gs.student_id = p_student_id;

  return query select v_item_code, v_item_id, v_rarity, v_dup, v_coins;
end;
$function$;
