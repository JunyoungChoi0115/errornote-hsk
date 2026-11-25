-- 홈 '?' 버튼으로 보내는 운영자 건의 — 별점 없는 글도 hsk_feedback 에 저장(kind='suggest')
alter table public.hsk_feedback alter column rating drop not null;
alter table public.hsk_feedback add column if not exists kind text not null default 'review';
alter table public.hsk_feedback add column if not exists category text;
alter table public.hsk_feedback add column if not exists page text;
alter table public.hsk_feedback drop constraint if exists hsk_feedback_kind_check;
alter table public.hsk_feedback add constraint hsk_feedback_kind_check check (kind in ('review', 'suggest'));
