-- 운영자가 문제의 정답·허용 답·해설을 고친 내용 — 정적 문항 JSON 위에 덧씌워 쓴다(원본은 그대로).
-- 신고(느낌표)로 들어온 답 오류를 코드 배포 없이 바로 고쳐 올리기 위한 표. 쓰기는 서버(service_role)만.
create table if not exists public.hsk_question_edits (
  qid         text primary key,
  answer      text,            -- 직접 쓰기·배열 문항의 정답(대표 답)
  a           integer,         -- 보기 고르기·O/X 문항의 정답 번호(0부터)
  e           text,            -- 해설
  acc         jsonb,           -- 허용 답 전체(null 이면 원본 유지, 배열이면 통째로 교체)
  updated_by  uuid references auth.users(id) on delete set null,
  updated_at  timestamptz not null default now()
);

alter table public.hsk_question_edits enable row level security;

-- 채점·표시에 쓰이므로 로그인한 사람은 누구나 읽기
drop policy if exists hsk_question_edits_read on public.hsk_question_edits;
create policy hsk_question_edits_read on public.hsk_question_edits for select to authenticated using (true);
