-- 기본 상의(무료, t00~t15) — 사용자 제공 레이어 시트 그림 자료
alter table public.avatar_looks add column if not exists top text;
-- 예전 SVG 머리 코드(m_*, f_*)는 새 그림 자료(h01~h18)로 대체되어 기본 머리로 돌린다
update public.avatar_looks set hair = null where hair is not null and hair !~ '^h[0-9]{2}$';
