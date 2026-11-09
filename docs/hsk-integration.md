# HSK 대비 사이트 통합 (2026-11)

옛 HSK 대비 사이트(hskpractice100.netlify.app, `index.html` 한 파일)를 errornote 로 옮긴 기록과 배포 절차.

## 무엇이 바뀌었나

| 구분 | 내용 |
|---|---|
| 디자인 | 색·글꼴·라운드·그림자를 HSK 사이트 것으로 교체 (`app/hsk-theme.css`, `app/globals.css` 의 `@theme inline`). 라이트/다크/시스템 테마 + 사계절 수묵화 배경(설정 → 화면). |
| 새 화면 | `/hsk-study` 단어 플래시카드 · `/hsk-practice` 유형별 문제·모의고사·틀린 문제 복습·단어장 퀴즈 · `/idioms` 사자성어 · `/trends` 신조어 · `/grammar` 문법 노트 · `/hsk-dictionary` 사전 · `/hsk-progress` 학습 기록 · `/friends` 친구 비교 · `/hsk-admin` 운영자 |
| 메뉴 | 하단 탭: 학습 · **단어** · **문제** · 오류 · 도구 · 성장. 오답 노트는 도구 허브로. 도구 허브에 "HSK 학습" 묶음, 학습 홈 바로가기에 HSK 코너 추가. |
| 합친 기능 | 단어장 → errornote `vocabulary`(`/api/vocab`) · 연속 학습일·XP → `gamification_stats`(단어 학습/정답 시 `updateStreak`, 정답 1개당 `XP_FOR_CORRECT_QUIZ`) |
| 데이터 | `public/hsk-practice-data/*.json` (단어 326 · 사전 1,319 · 신조어 401 · 성어 100 · 문제 659 · 문법 노트 8편). 브라우저가 처음 한 번 받아 캐시. |
| 코드 | `lib/hsk-practice/*` (SRS·문제 구성·단어 찾기·진도 훅), `components/hsk-practice/*`, `app/api/hsk-practice/*` |
| DB | `supabase/migrations/20261109000001_hsk_practice.sql` — `hsk_progress`, `friend_stats`, `friendships`(+함수 3개), `hsk_feedback`, `hsk_admins` |

## 배포 (Vercel + 새 Supabase 프로젝트)

1. **Supabase 새 프로젝트** 만들기 (리전: Northeast Asia (Seoul) 권장).
2. **마이그레이션 적용** — `supabase/migrations/` 의 SQL 을 **파일 이름 순서대로** SQL Editor 에서 실행하거나,
   Supabase CLI 로 `supabase link --project-ref <ref>` → `supabase db push`.
   마지막 파일이 `20261109000001_hsk_practice.sql` 이다.
3. **운영자 등록** — 가입 후 SQL Editor 에서:
   ```sql
   insert into public.hsk_admins (user_id)
   select id from auth.users where email = '운영자@이메일' on conflict do nothing;
   ```
4. **Supabase Auth 설정** — Authentication → URL Configuration 의 Site URL / Redirect URLs 에 Vercel 주소 추가.
5. **Vercel** — GitHub 저장소 Import → Framework: Next.js (자동). Root 그대로.
6. **환경변수** (Vercel → Settings → Environment Variables)
   - 필수: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ANTHROPIC_API_KEY`
   - 주소: `NEXT_PUBLIC_APP_URL=https://<배포 주소>`
   - cron 쓰면: `CRON_SECRET`
   - 선택: ElevenLabs·Resend·카카오·VAPID·번역 키 (없으면 해당 기능만 꺼짐, `.env.example` 참고)
7. 배포 후 확인: 가입 → `/hsk-study` 카드 학습 → `/hsk-practice` 문제 → 설정에서 다크 모드·계절 → `/friends` 코드 연결.

> HSK 연습 화면(단어·문제·성어·신조어·사전·문법)은 AI 키 없이도 동작한다. Supabase 만 연결되면 진도가 저장된다.

## 현재 배포 상태 (2026-11-09)

- Supabase 프로젝트 `errornote-hsk` (ref `ioxrhllblpgbzngfjsfs`, 서울 리전) 생성 완료
- 마이그레이션 전체 + `20261109000002_revoke_anon_definer_functions.sql`(보안 보강) 적용 완료, 테이블 58개 모두 RLS 켜짐
- 가입 시 프로필·개인 학습반 자동 생성 확인
- 남은 일: Vercel 연결·환경변수, 운영자 등록(가입 후), Auth Site URL 설정

## 운영자가 정해야 할 것

- **기출 원문 문항 출제 여부** — 문제 659개 중 출처가 "기출"인 문항 85개, 출처 표시가 없는 문항 58개가 있다.
  errornote 원칙(`docs/dashboard-features.md`: 실제 기출 원문이 아니라 AI 생성 문제만)과 맞추려면
  `lib/hsk-practice/constants.ts` 의 `INCLUDE_EXAM_ITEMS` 를 `false` 로 바꾼다(오리지널 476 + 수업 변형 40 만 출제).
- **단어 사전 출처** — `dict.json`(1,319단어)은 원본 주석상 시판 교재 단어 목록을 바탕으로 한다. 공개 배포 전 사용 범위를 확인할 것.

## 기존 hskpractice100 사용자

새 Supabase 로 새로 시작한다(기존 사이트·데이터는 그대로 둠). 옮기고 싶으면 옛 프로젝트의 `progress.data` 를
새 프로젝트의 `hsk_progress.data` 로 그대로 복사하면 된다(구조 동일, 단 `wordbook` 배열은 `vocabulary` 테이블로 따로 옮겨야 함).
