-- ============================================================================
-- 신조어 예문 원어민 확인 설문 (/trend-survey, 로그인 없이 공개)
--   매주 50개 단어의 실제 예문(출처 포함)을 모아 trend_survey_words / trend_survey_candidates 에 넣고,
--   원어민이 자연스러움(score 1~5)·쓰는 자리·수정 제안을 남기면 trend_survey_ratings 에 쌓인다.
--   예문이 없는 단어는 원어민이 직접 예문을 제안(trend_survey_proposals).
--   통과 기준(평가 2건 이상, 평균 4점 이상)을 넘은 예문만 today热词 데이터(trend.json)에 반영.
-- 모든 읽기·쓰기는 서버 API(service_role)로만 — RLS 켜고 정책 없음.
-- ============================================================================

create table if not exists public.trend_survey_words (
  batch       int  not null,
  word        text not null,
  pinyin      text,
  gloss       text,
  created_at  timestamptz not null default now(),
  primary key (batch, word)
);

create table if not exists public.trend_survey_candidates (
  id          uuid primary key default gen_random_uuid(),
  batch       int  not null,
  word        text not null,
  sentence    text not null,
  src         text,
  kind        text not null default 'collected' check (kind in ('collected', 'proposed')),
  status      text not null default 'open' check (status in ('open', 'approved', 'rejected')),
  created_at  timestamptz not null default now(),
  unique (word, sentence)
);
create index if not exists trend_survey_candidates_batch_idx on public.trend_survey_candidates (batch, word);

create table if not exists public.trend_survey_ratings (
  id            bigint generated always as identity primary key,
  candidate_id  uuid not null references public.trend_survey_candidates(id) on delete cascade,
  client_id     text not null,
  rater         text,
  score         smallint not null check (score between 1 and 5),
  register      text check (register in ('chat', 'talk', 'formal', 'none')),
  fix           text check (char_length(fix) <= 300),
  created_at    timestamptz not null default now(),
  unique (candidate_id, client_id)
);

create table if not exists public.trend_survey_proposals (
  id          bigint generated always as identity primary key,
  batch       int  not null,
  word        text not null,
  sentence    text not null check (char_length(sentence) between 2 and 300),
  client_id   text not null,
  rater       text,
  created_at  timestamptz not null default now()
);

alter table public.trend_survey_words enable row level security;
alter table public.trend_survey_candidates enable row level security;
alter table public.trend_survey_ratings enable row level security;
alter table public.trend_survey_proposals enable row level security;
