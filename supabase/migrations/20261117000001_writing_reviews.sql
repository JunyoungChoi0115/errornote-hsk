-- 작문 검토 요청 — 무료 모드에선 규칙 점검이 '의심'만 찾으므로, 교수자·동료가 직접 확정·수정·추가한다.
-- 쓰기는 서버(service_role)만. 읽기는 요청한 학생과 지정된 검토자만.
create table if not exists public.writing_reviews (
  id             uuid primary key default gen_random_uuid(),
  session_id     uuid not null references public.sessions(id) on delete cascade,
  student_id     uuid not null references auth.users(id) on delete cascade,
  class_id       uuid references public.classes(id) on delete set null,
  reviewer_id    uuid not null references auth.users(id) on delete cascade,
  reviewer_kind  text not null check (reviewer_kind in ('professor', 'peer')),
  request_note   text,
  status         text not null default 'requested' check (status in ('requested', 'reviewed')),
  review_comment text,
  reviewed_at    timestamptz,
  created_at     timestamptz not null default now()
);

create index if not exists idx_writing_reviews_reviewer on public.writing_reviews (reviewer_id, status, created_at desc);
create index if not exists idx_writing_reviews_student on public.writing_reviews (student_id, created_at desc);
create index if not exists idx_writing_reviews_session on public.writing_reviews (session_id);

alter table public.writing_reviews enable row level security;

drop policy if exists writing_reviews_read on public.writing_reviews;
create policy writing_reviews_read on public.writing_reviews for select to authenticated
  using (student_id = auth.uid() or reviewer_id = auth.uid());
