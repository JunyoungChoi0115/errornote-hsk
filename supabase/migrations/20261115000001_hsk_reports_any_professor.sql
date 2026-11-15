-- 학생이 수업 반 교수님뿐 아니라 교수자로 등록된 어느 교수님께나 풀이를 보낼 수 있게
--   professor_id : 받는 교수님(반으로 보낸 경우 그 반 교수님으로 채움)
--   class_id     : 반을 거치지 않고 바로 보낸 풀이는 비어 있음
-- profiles 와 이어지는 외래키가 둘이 되면 profiles(...) 조인이 모호해지므로 auth.users 를 참조한다.
alter table public.hsk_practice_reports
  add column if not exists professor_id uuid references auth.users(id) on delete cascade;

update public.hsk_practice_reports r
   set professor_id = c.professor_id
  from public.classes c
 where r.class_id = c.id and r.professor_id is null;

alter table public.hsk_practice_reports alter column class_id drop not null;

create index if not exists idx_hsk_practice_reports_professor_created
  on public.hsk_practice_reports (professor_id, created_at desc);

drop policy if exists hsk_practice_reports_professor_select on public.hsk_practice_reports;
create policy hsk_practice_reports_professor_select on public.hsk_practice_reports for select
  using (professor_id = auth.uid() or (class_id is not null and public.owns_class(class_id)));

drop policy if exists hsk_practice_reports_professor_delete on public.hsk_practice_reports;
create policy hsk_practice_reports_professor_delete on public.hsk_practice_reports for delete
  using (professor_id = auth.uid() or (class_id is not null and public.owns_class(class_id)));
