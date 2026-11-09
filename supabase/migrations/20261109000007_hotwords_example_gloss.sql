-- 今日热词 예문 병음·뜻(무료 모드: AI 없이 운영자가 입력해 보여 준다)
alter table public.hotwords
  add column if not exists example_pinyin text,
  add column if not exists example_meaning text;
