-- ============================================================================
-- 학생이 '문제' 탭에서 푼 결과를 교수님께 보내기
--   hsk_practice_reports : 학생 → 반(교수) 로 보낸 풀이 기록(문항 ID·고른 보기·정오)
-- 문항 본문은 public/hsk-practice-data/questions.json 에 있고 여기엔 ID 만 저장한다.
-- 채점은 서버가 문항 은행과 대조해 하고, 쓰기는 서버(service_role)만 한다.
-- ============================================================================

create table if not exists public.hsk_practice_reports (
  id          uuid primary key default gen_random_uuid(),
  student_id  uuid not null references public.profiles(id) on delete cascade,
  class_id    uuid not null references public.classes(id) on delete cascade,
  title       text not null,
  answers     jsonb not null default '[]'::jsonb,   -- [{id, chosen, correct}]
  score       int not null default 0,
  total       int not null default 0,
  created_at  timestamptz not null default now()
);

create index if not exists idx_hsk_practice_reports_class_created
  on public.hsk_practice_reports (class_id, created_at desc);
create index if not exists idx_hsk_practice_reports_student
  on public.hsk_practice_reports (student_id, created_at desc);

alter table public.hsk_practice_reports enable row level security;

-- 학생: 본인이 보낸 것만 읽기 (쓰기 정책 없음 → 서버만 기록)
drop policy if exists hsk_practice_reports_student_select on public.hsk_practice_reports;
create policy hsk_practice_reports_student_select on public.hsk_practice_reports for select
  using (student_id = auth.uid());

-- 교수: 본인 반으로 온 것 읽기·삭제
drop policy if exists hsk_practice_reports_professor_select on public.hsk_practice_reports;
create policy hsk_practice_reports_professor_select on public.hsk_practice_reports for select
  using (public.owns_class(class_id));

drop policy if exists hsk_practice_reports_professor_delete on public.hsk_practice_reports;
create policy hsk_practice_reports_professor_delete on public.hsk_practice_reports for delete
  using (public.owns_class(class_id));
