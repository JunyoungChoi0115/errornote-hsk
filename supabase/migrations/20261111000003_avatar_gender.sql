-- 아바타 여성/남성 선택
alter table public.avatar_looks add column if not exists gender text not null default 'female'
  check (gender in ('female', 'male'));
