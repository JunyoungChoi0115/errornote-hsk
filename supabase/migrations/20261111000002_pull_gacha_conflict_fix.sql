-- pull_gacha: on conflict (student_id, item_id) 의 item_id 가 출력 열 이름과 겹쳐 모호하던 문제 — #variable_conflict use_column
create or replace function public.pull_gacha(p_student_id uuid, p_cost integer)
 returns table(item_code text, item_id uuid, rarity text, is_duplicate boolean, activity_coins integer)
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
#variable_conflict use_column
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
