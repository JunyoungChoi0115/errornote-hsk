-- 학생이 점수(score)를 직접 고칠 수 없도록 제출 쓰기는 서버(service_role)만 한다.
-- /api/hsk-practice/assignments/[id]/submit 이 수강 여부를 확인하고 채점한 뒤 저장한다.
drop policy if exists hsk_submissions_student_insert on public.hsk_assignment_submissions;
drop policy if exists hsk_submissions_student_update on public.hsk_assignment_submissions;
