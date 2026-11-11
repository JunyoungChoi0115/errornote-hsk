-- 의상 지도 — 도시·지역 의상 세트를 다 모으면 1회 보석 보상(lib/costume-regions.ts)
-- region: 세트 id 또는 'all'(모든 지역 완성). 쓰기는 서버(service_role)만, 학생은 본인 기록만 읽는다.
create table if not exists public.costume_region_claims (
  student_id  uuid not null references public.profiles(id) on delete cascade,
  region      text not null,
  coins       int  not null default 0,
  created_at  timestamptz not null default now(),
  primary key (student_id, region)
);

alter table public.costume_region_claims enable row level security;

drop policy if exists costume_region_claims_student_select on public.costume_region_claims;
create policy costume_region_claims_student_select on public.costume_region_claims for select
  using (student_id = auth.uid());
