-- ============================================================================
-- 오늘의 목표 보상 기록 — 무료 학습 목표(작문·HSK 문제·단어 카드)를 채우면 보석(activity_coins) 적립.
--   daily_goal_claims : 학생·날짜(KST)·항목별 1회만 보상받도록 기록 (PK 로 중복 차단)
--   item: writing | quiz | cards | bonus(셋 다 채움)
-- 쓰기는 서버(service_role)만, 학생은 본인 기록만 읽는다.
-- ============================================================================

create table if not exists public.daily_goal_claims (
  student_id  uuid not null references public.profiles(id) on delete cascade,
  goal_date   date not null,
  item        text not null check (item in ('writing', 'quiz', 'cards', 'bonus')),
  coins       int  not null default 0,
  created_at  timestamptz not null default now(),
  primary key (student_id, goal_date, item)
);

alter table public.daily_goal_claims enable row level security;

drop policy if exists daily_goal_claims_student_select on public.daily_goal_claims;
create policy daily_goal_claims_student_select on public.daily_goal_claims for select
  using (student_id = auth.uid());
