-- ============================================================================
-- HSK 연습 기능 통합 (옛 hskpractice100 사이트 → errornote)
--   1) hsk_progress   : 플래시카드(SRS)·문제 풀이 진도(JSON 한 덩어리, 원본 progress 테이블과 같은 구조)
--   2) friend_stats / friendships + 함수 : 친구와 학습량 비교 (원본 friends_setup.sql)
--   3) hsk_feedback   : 별점·의견 보내기
--   4) hsk_admins     : 피드백·전체 학습 현황을 볼 수 있는 운영자 명단
--      (profiles 에 is_admin 컬럼을 두지 않는 이유: profiles_self_update 정책으로
--       본인이 자기 행을 고칠 수 있어 스스로 관리자가 될 수 있기 때문. 이 테이블은
--       쓰기 정책이 없어 SQL Editor(서비스 권한)에서만 추가할 수 있다.)
-- 단어장은 errornote 의 vocabulary 테이블을, 연속 학습일은 gamification_stats 를 그대로 쓴다.
-- 여러 번 실행해도 안전하다.
-- ============================================================================

-- 1) 진도 ----------------------------------------------------------------------
create table if not exists public.hsk_progress (
  student_id uuid primary key references public.profiles(id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.hsk_progress enable row level security;

drop policy if exists hsk_progress_select_own on public.hsk_progress;
create policy hsk_progress_select_own on public.hsk_progress for select
  using (student_id = auth.uid());

drop policy if exists hsk_progress_insert_own on public.hsk_progress;
create policy hsk_progress_insert_own on public.hsk_progress for insert
  with check (student_id = auth.uid());

drop policy if exists hsk_progress_update_own on public.hsk_progress;
create policy hsk_progress_update_own on public.hsk_progress for update
  using (student_id = auth.uid()) with check (student_id = auth.uid());

-- 2) 친구 비교 -------------------------------------------------------------------
-- 친구에게 공개하는 최소 통계 (이메일·상세 진도는 저장하지 않음)
create table if not exists public.friend_stats (
  user_id      uuid primary key references auth.users(id) on delete cascade,
  code         text not null unique default upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6)),
  nickname     text not null,
  stat_date    date not null default current_date,
  streak       int  not null default 0,
  today_learn  int  not null default 0,
  today_quiz   int  not null default 0,
  week_learn   int  not null default 0,
  week_quiz    int  not null default 0,
  week_correct int  not null default 0,
  learned      int  not null default 0,
  updated_at   timestamptz not null default now()
);

-- 친구 관계 (항상 양방향으로 2행 저장)
create table if not exists public.friendships (
  user_id    uuid not null references auth.users(id) on delete cascade,
  friend_id  uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, friend_id),
  check (user_id <> friend_id)
);

alter table public.friend_stats enable row level security;
alter table public.friendships  enable row level security;

-- 내 통계 + 내 친구의 통계만 읽을 수 있고, 쓰기는 내 행만
drop policy if exists friend_stats_select on public.friend_stats;
create policy friend_stats_select on public.friend_stats for select
  using (user_id = auth.uid()
         or user_id in (select friend_id from public.friendships where user_id = auth.uid()));

drop policy if exists friend_stats_insert on public.friend_stats;
create policy friend_stats_insert on public.friend_stats for insert
  with check (user_id = auth.uid());

drop policy if exists friend_stats_update on public.friend_stats;
create policy friend_stats_update on public.friend_stats for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists friendships_select on public.friendships;
create policy friendships_select on public.friendships for select
  using (user_id = auth.uid());

-- 친구 관계는 아래 함수로만 바꿀 수 있음
create or replace function public.add_friend_by_code(p_code text)
returns text language plpgsql security definer set search_path = public as $$
declare fid uuid; nick text;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  select user_id, nickname into fid, nick from public.friend_stats where code = upper(trim(p_code));
  if fid is null then raise exception 'code_not_found'; end if;
  if fid = auth.uid() then raise exception 'self'; end if;
  insert into public.friendships(user_id, friend_id) values (auth.uid(), fid), (fid, auth.uid())
    on conflict do nothing;
  return nick;
end $$;

create or replace function public.remove_friend(p_friend uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  delete from public.friendships
   where (user_id = auth.uid() and friend_id = p_friend)
      or (user_id = p_friend and friend_id = auth.uid());
end $$;

create or replace function public.leave_friends()
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  delete from public.friendships where user_id = auth.uid() or friend_id = auth.uid();
  delete from public.friend_stats where user_id = auth.uid();
end $$;

revoke all on function public.add_friend_by_code(text) from public, anon;
revoke all on function public.remove_friend(uuid)      from public, anon;
revoke all on function public.leave_friends()          from public, anon;
grant execute on function public.add_friend_by_code(text) to authenticated;
grant execute on function public.remove_friend(uuid)      to authenticated;
grant execute on function public.leave_friends()          to authenticated;

-- 3) 운영자 명단 -------------------------------------------------------------------
create table if not exists public.hsk_admins (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.hsk_admins enable row level security;
-- 본인이 운영자인지만 확인 가능(쓰기 정책 없음 → SQL Editor 에서만 추가)
drop policy if exists hsk_admins_select_self on public.hsk_admins;
create policy hsk_admins_select_self on public.hsk_admins for select
  using (user_id = auth.uid());

-- 4) 피드백 ---------------------------------------------------------------------
create table if not exists public.hsk_feedback (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  email       text,
  rating      int  not null check (rating between 1 and 5),
  pros        text not null default '',
  cons        text not null default '',
  suggestions text not null default '',
  created_at  timestamptz not null default now()
);
alter table public.hsk_feedback enable row level security;

drop policy if exists hsk_feedback_insert_own on public.hsk_feedback;
create policy hsk_feedback_insert_own on public.hsk_feedback for insert
  with check (user_id = auth.uid());

drop policy if exists hsk_feedback_select_admin on public.hsk_feedback;
create policy hsk_feedback_select_admin on public.hsk_feedback for select
  using (exists (select 1 from public.hsk_admins a where a.user_id = auth.uid()));

create index if not exists hsk_feedback_created_idx on public.hsk_feedback (created_at desc);

-- 운영자 추가 예시 (SQL Editor 에서 이메일만 바꿔 실행):
--   insert into public.hsk_admins (user_id)
--   select id from auth.users where email = 'you@example.com'
--   on conflict do nothing;
