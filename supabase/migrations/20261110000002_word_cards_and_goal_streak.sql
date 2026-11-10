-- ============================================================================
-- 1) 단어 카드 뽑기(학습 연계 수집) — 보석으로 신조어(今日热词)·성어 카드를 뽑아 도감에 모은다.
--    word_cards : 학생별 보유 카드(card_key = 단어 한자), 중복 뽑기는 count 증가
-- 2) 오늘의 목표 연속 달성 보상 — 3·7·14·30일 연속으로 목표를 모두 채우면 꾸미기 아이템 지급
--    goal_streak_rewards : 마일스톤별 1회 지급 기록
-- 쓰기는 서버(service_role)만, 학생은 본인 기록만 읽는다.
-- ============================================================================

create table if not exists public.word_cards (
  student_id  uuid not null references public.profiles(id) on delete cascade,
  card_key    text not null,
  kind        text not null check (kind in ('trend', 'idiom')),
  count       int  not null default 1,
  first_at    timestamptz not null default now(),
  last_at     timestamptz not null default now(),
  primary key (student_id, card_key)
);

alter table public.word_cards enable row level security;

drop policy if exists word_cards_student_select on public.word_cards;
create policy word_cards_student_select on public.word_cards for select
  using (student_id = auth.uid());

create table if not exists public.goal_streak_rewards (
  student_id  uuid not null references public.profiles(id) on delete cascade,
  milestone   int  not null,
  item_code   text not null,
  coins       int  not null default 0,
  created_at  timestamptz not null default now(),
  primary key (student_id, milestone)
);

alter table public.goal_streak_rewards enable row level security;

drop policy if exists goal_streak_rewards_student_select on public.goal_streak_rewards;
create policy goal_streak_rewards_student_select on public.goal_streak_rewards for select
  using (student_id = auth.uid());
