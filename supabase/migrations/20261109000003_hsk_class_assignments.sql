-- ============================================================================
-- 교수자 HSK 문제 배포
--   hsk_assignments            : 교수가 반(class)에 내는 HSK 문제 세트(유형·급수·문항 ID 고정)
--   hsk_assignment_submissions : 학생 제출(고른 보기 텍스트·점수)
-- 문항 본문은 public/hsk-practice-data/questions.json 에 있고 여기엔 ID 만 저장한다.
-- 채점은 서버(API)가 문항 은행과 대조해 한다(보기 순서와 무관하게 보기 텍스트로 비교).
-- ============================================================================

create table if not exists public.hsk_assignments (
  id            uuid primary key default gen_random_uuid(),
  class_id      uuid not null references public.classes(id) on delete cascade,
  professor_id  uuid not null references public.profiles(id) on delete cascade,
  title         text not null,
  modes         text[] not null default '{}',
  level         text not null default 'all' check (level in ('all', '4', '5', '6')),
  question_ids  text[] not null,
  due_date      timestamptz,
  created_at    timestamptz not null default now(),
  check (cardinality(question_ids) between 1 and 50)
);

create index if not exists idx_hsk_assignments_class_created
  on public.hsk_assignments (class_id, created_at desc);

alter table public.hsk_assignments enable row level security;

drop policy if exists hsk_assignments_professor_all on public.hsk_assignments;
create policy hsk_assignments_professor_all on public.hsk_assignments for all
  using (professor_id = auth.uid() and public.owns_class(class_id))
  with check (professor_id = auth.uid() and public.owns_class(class_id));

drop policy if exists hsk_assignments_student_select on public.hsk_assignments;
create policy hsk_assignments_student_select on public.hsk_assignments for select
  using (public.is_enrolled(class_id));

create table if not exists public.hsk_assignment_submissions (
  id             uuid primary key default gen_random_uuid(),
  assignment_id  uuid not null references public.hsk_assignments(id) on delete cascade,
  student_id     uuid not null references public.profiles(id) on delete cascade,
  answers        jsonb not null default '[]'::jsonb,   -- [{id, chosen, correct}]
  score          int not null default 0,
  total          int not null default 0,
  submitted_at   timestamptz not null default now(),
  unique (assignment_id, student_id)
);

create index if not exists idx_hsk_submissions_assignment
  on public.hsk_assignment_submissions (assignment_id);

alter table public.hsk_assignment_submissions enable row level security;

-- 학생: 본인 제출만, 그리고 수강 중인 반의 세트에만 제출 가능
drop policy if exists hsk_submissions_student_select on public.hsk_assignment_submissions;
create policy hsk_submissions_student_select on public.hsk_assignment_submissions for select
  using (student_id = auth.uid());

drop policy if exists hsk_submissions_student_insert on public.hsk_assignment_submissions;
create policy hsk_submissions_student_insert on public.hsk_assignment_submissions for insert
  with check (
    student_id = auth.uid()
    and exists (
      select 1 from public.hsk_assignments a
      where a.id = assignment_id and public.is_enrolled(a.class_id)
    )
  );

drop policy if exists hsk_submissions_student_update on public.hsk_assignment_submissions;
create policy hsk_submissions_student_update on public.hsk_assignment_submissions for update
  using (student_id = auth.uid())
  with check (student_id = auth.uid());

-- 교수: 본인 반 세트의 제출 전체 조회
drop policy if exists hsk_submissions_professor_select on public.hsk_assignment_submissions;
create policy hsk_submissions_professor_select on public.hsk_assignment_submissions for select
  using (
    exists (
      select 1 from public.hsk_assignments a
      where a.id = assignment_id and public.owns_class(a.class_id)
    )
  );
