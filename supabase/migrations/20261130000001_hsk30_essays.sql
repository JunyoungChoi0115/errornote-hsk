-- HSK 3.0 쓰기 연습 기록 + 자동 첨삭 결과 (무료 규칙 기반)
create table if not exists public.hsk30_essays (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  level smallint not null check (level in (5, 6)),
  part smallint not null check (part in (1, 2)),
  kind text not null,
  prompt text not null,
  body text not null,
  char_count int not null default 0,
  target int not null default 0,
  checks jsonb not null default '[]'::jsonb,
  issues jsonb not null default '[]'::jsonb,
  revised text,
  created_at timestamptz not null default now()
);
create index if not exists hsk30_essays_user_idx on public.hsk30_essays (user_id, created_at desc);
alter table public.hsk30_essays enable row level security;
drop policy if exists "hsk30_essays own select" on public.hsk30_essays;
create policy "hsk30_essays own select" on public.hsk30_essays for select using (auth.uid() = user_id);
drop policy if exists "hsk30_essays own insert" on public.hsk30_essays;
create policy "hsk30_essays own insert" on public.hsk30_essays for insert with check (auth.uid() = user_id);
drop policy if exists "hsk30_essays own delete" on public.hsk30_essays;
create policy "hsk30_essays own delete" on public.hsk30_essays for delete using (auth.uid() = user_id);
