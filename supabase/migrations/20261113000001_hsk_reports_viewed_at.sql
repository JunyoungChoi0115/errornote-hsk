-- 교수가 받은 풀이를 처음 연 시각 — 받은 풀이 목록의 NEW 표시·새 풀이 수
alter table public.hsk_practice_reports add column if not exists viewed_at timestamptz;
