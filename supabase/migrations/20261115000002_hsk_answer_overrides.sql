-- 교수자가 '이 답도 정답'으로 인정한 답 — 직접 쓰기·어순 배열 문항의 허용 답(acc)에 더해진다.
-- 문항 본문은 정적 JSON 이라 여기엔 문항 ID 와 인정한 답만 둔다. 쓰기는 서버(service_role)만.
create table if not exists public.hsk_answer_overrides (
  id          uuid primary key default gen_random_uuid(),
  qid         text not null,
  answer      text not null,
  created_by  uuid references auth.users(id) on delete set null,
  created_at  timestamptz not null default now(),
  unique (qid, answer)
);

alter table public.hsk_answer_overrides enable row level security;

-- 채점에 쓰이므로 로그인한 사람은 누구나 읽기
drop policy if exists hsk_answer_overrides_read on public.hsk_answer_overrides;
create policy hsk_answer_overrides_read on public.hsk_answer_overrides for select to authenticated using (true);
