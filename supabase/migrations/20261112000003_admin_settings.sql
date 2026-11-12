-- 운영자 설정(서비스 권한 전용, 정책 없음) — 숨긴 기능을 보려면 넣는 '운영자 보기 코드'의 해시 등.
create table if not exists public.admin_settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);
alter table public.admin_settings enable row level security;
