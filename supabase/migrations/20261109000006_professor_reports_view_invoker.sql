-- 보안 권고(security_definer_view): professor_reports_latest 가 만든 사람 권한으로 실행돼
-- professor_reports 의 RLS(본인 반 리포트만)를 우회할 수 있었다 → 조회하는 사람 권한으로 바꾼다.
alter view public.professor_reports_latest set (security_invoker = true);
