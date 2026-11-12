-- 기능 공개 여부 — 운영자(hsk_admins)가 기능별로 '모두에게(on) / 운영자만(admin)'을 정한다.
-- 행이 없으면 코드(lib/features.ts)의 기본값을 쓴다.
create table if not exists public.feature_flags (
  key text primary key,
  visibility text not null check (visibility in ('on', 'admin')),
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);
alter table public.feature_flags enable row level security;
drop policy if exists feature_flags_read on public.feature_flags;
create policy feature_flags_read on public.feature_flags for select to authenticated using (true);
-- 쓰기는 서버(API)가 운영자 확인 후 서비스 권한으로만 한다.
