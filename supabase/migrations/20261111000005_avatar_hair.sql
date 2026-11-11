-- 아바타 머리 모양·색 (뽑기 없이 누구나 고를 수 있음)
alter table public.avatar_looks add column if not exists hair text;
alter table public.avatar_looks add column if not exists hair_color text;
