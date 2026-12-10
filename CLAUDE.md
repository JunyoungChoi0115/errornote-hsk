# CLAUDE.md — errornote.ai

AI-powered Chinese writing error correction PWA for Korean university students.
Students submit Chinese text → Claude API returns structured error cards → professors see aggregate dashboards.

> 공개용 프로젝트 소개는 [README.md](README.md), 전체 제품 명세는 [errornote.md](errornote.md) 참고. 이 문서는 개발자(특히 Claude Code) 대상 가이드입니다.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router, `[locale]` route segment) |
| Styling | Tailwind CSS — slate/indigo palette |
| Auth + DB | Supabase (PostgreSQL, RLS, Realtime) |
| AI | Claude API via `@anthropic-ai/sdk` |
| i18n | next-intl — `messages/{ko,en,zh-CN,zh-TW}.json` |
| Types | Handwritten `types/database.ts` (mirrors Supabase schema) |

---

## Local Dev Setup

```bash
cp .env.example .env.local   # fill in real values (see Env Vars below)
npm install
npm run dev                  # http://localhost:3000
```

Requires a Supabase project with migrations applied (see DB Migrations below).

---

## Env Vars

Copy `.env.example` to `.env.local` and fill in the values below.

### Required (app won't start without these)

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key (browser-safe, RLS applied) |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key — server only, bypasses RLS |
| `ANTHROPIC_API_KEY` | Claude API key — used in `lib/claude.ts` |

### Optional (features degrade gracefully without these)

| Variable | Feature |
|---|---|
| `RESEND_API_KEY` | Weekly card-news email delivery |
| `RESEND_FROM_EMAIL` | Sender address (default: `errornote <noreply@errornote.ai>`) |
| `KAKAO_CLIENT_ID` / `KAKAO_CLIENT_SECRET` | Kakao notification OAuth |
| `NEXT_PUBLIC_KAKAO_REDIRECT_URI` | Kakao OAuth callback URL |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` | PWA web push |
| `WEB_PUSH_SUBJECT` | Web push sender identity |
| `ELEVENLABS_API_KEY` | HSK 듣기 TTS 음성(`/hsk/session` 영역=듣기). 없으면 대본 표시로 폴백 |
| `ELEVENLABS_VOICE_ID` / `ELEVENLABS_MODEL_ID` | ElevenLabs 보이스·모델 재정의(선택) |
| `ELEVENLABS_VOICE_ID_BRIGHT` | 今日热词 발음용 "밝은 하이톤" 보이스 풀(쉼표 목록). 미설정 시 여성 풀에서 랜덤 |
| `DEEPL_API_KEY` | DeepL translation comparison |
| `PAPAGO_CLIENT_ID` / `PAPAGO_CLIENT_SECRET` | Papago translation comparison |
| `OPENAI_API_KEY` / `OPENAI_TRANSLATE_MODEL` | GPT translation comparison |
| `NEXT_PUBLIC_APP_URL` | Public URL for email links (default: `http://localhost:3000`) |
| `CRON_SECRET` | Vercel Cron authentication secret |
| `GUEST_LOGIN` | 로그인 화면 QR 게스트 로그인(`lib/guest.ts`). `off` 면 끔 |
| `SENTRY_DSN` / `NEXT_PUBLIC_SENTRY_DSN` | Error monitoring (`@sentry/nextjs` is installed; set DSN to activate, else structured JSON logs) |

---

## Directory Structure

```
app/
  [locale]/              # All UI under locale prefix (ko/en/ja)
    (professor)/         # Professor route group (RLS: role = 'professor')
      dashboard/         # Class overview, student error aggregates
      classes/[classId]/
        page.tsx         # Class detail — student table with fossilization data
        assignments/     # Assignment list + detail
        rubrics/         # Rubric management
        corpus/          # RAG file upload (PDF/DOCX/TXT, max 10 MB, 20 files/class)
        live/            # Realtime class mode — 5 s polling + Supabase Realtime
      marketplace/       # Professor corpus sharing marketplace
      reports/           # Weekly AI-generated professor reports
      settings/api-keys/ # LMS public API key management
    (student)/           # Student route group (RLS: role = 'student')
  api/                   # Route handlers — Claude calls must live here
lib/                     # Pure business logic — do NOT modify logic here
  supabase.ts            # createBrowserClient / createServerClient / createAdminClient
  claude.ts              # completeJSON / streamText wrappers
  analysis.ts            # Error card parsing
  fossilization.ts       # FOSSILIZATION_THRESHOLD = 3
  realtime.ts            # subscribeToClassErrorInserts / subscribeToLiveSession / createPollTicker
  prompts/               # Chapter-specific system prompts
components/
  ui/                    # Shared primitives (Button, Card, etc.) — do NOT modify
messages/
  ko.json / en.json / zh-CN.json / zh-TW.json   # Translation strings
types/
  database.ts            # Handwritten Supabase DB types — update when adding migrations
supabase/
  migrations/            # SQL migration files — do NOT modify
  seed.sql
```

---

## Commands

```bash
npm run dev          # Start dev server
npm run build        # Production build
npm run typecheck    # tsc --noEmit (no emit, type errors only)
npm run lint         # ESLint
npm test             # Run unit tests with Vitest (single run)
npm run test:watch   # Vitest watch mode
npm run db:types     # Regenerate types/database.ts from local Supabase
                     # Requires: Docker Desktop + Supabase CLI
npm run test:e2e     # Playwright E2E tests (requires dev server running)
npm run test:e2e:ui  # Playwright interactive UI mode
```

Unit tests live alongside lib files: `lib/*.test.ts` (analysis, error-cards, fossilization, gamification).

E2E tests live in `e2e/`. Required env vars for E2E:
- `TEST_STUDENT_EMAIL` / `TEST_STUDENT_PASSWORD` — test student account
- `TEST_PROFESSOR_EMAIL` / `TEST_PROFESSOR_PASSWORD` — test professor account

---

## DB Migrations

Migrations are in `supabase/migrations/` as timestamped SQL files. **Never edit existing migration files.**

To apply all migrations to a local Supabase instance:

```bash
supabase start          # start local Supabase (Docker required)
supabase db reset       # drop + recreate schema, replay all migrations + seed.sql
```

After adding a new migration, regenerate types:

```bash
npm run db:types        # overwrites types/database.ts in place
```

The type file is handwritten until Docker Desktop is available; keep `types/database.ts` in sync with new migrations by hand if `npm run db:types` cannot run.

---

## i18n Conventions

- **Server components**: `import { getTranslations } from 'next-intl/server'` → `const t = await getTranslations('pages.professor.<section>')`
- **Client components** (`'use client'`): `import { useTranslations } from 'next-intl'` → `const t = useTranslations('pages.professor.<section>')`
- Add new keys to all four files (`ko.json`, `en.json`, `zh-CN.json`, `zh-TW.json`) simultaneously.
- 메시지 파일에 없는 하드코딩 문구는 `lib/ui-i18n.ts` 의 `tx(ko, en, 简体)` 로 처리 — 繁體는 간체를 자동 변환한다.
- Namespace convention: `pages.professor.<page>` / `pages.student.<page>` / `components.<component>`

---

## Key Constraints

- **`lib/`** — change types/imports only; never alter function logic
- **`supabase/migrations/`** — append-only; never edit existing files
- **`app/api/`** — business logic lives here; treat as a boundary
- **`components/ui/`** — shared primitives; do not modify
- Claude API calls must only be made from `app/api/` route handlers, never from Client Components
- `types/database.ts` is the single source of Supabase table types; all `supabase.from('table')` calls are typed through it

## 게임화 / 인게이지먼트
- 설계 기준: docs/gamification-spec.md (재미 우선, 무벌점, 닫힘 루프, 과잉 게임화 경계)

## 대시보드 확장 (실전 HSK · 今日热词)
- 기능·로직 정의: docs/dashboard-features.md
- 두 기능 모두 "입장하기" 시 기존 3분할 워크스페이스를 재사용(`?mode=hsk|hotword`), 오류카드→내 오류 파이프라인 그대로 사용
- 今日热词는 기존 주간 카드뉴스(weekly_cardnews)와 **완전 별개** — 테이블·로직 분리(hotwords/hotword_feedback/hotword_impressions)
- 신규 마이그레이션: `20260715000002_dashboard_features.sql`

## HSK 연습 (옛 hskpractice100 통합, 2026-11)
- 정리 문서: docs/hsk-integration.md (배포 절차·운영자 등록·기출 문항 옵션)
- 디자인 토큰: app/hsk-theme.css(색 변수·다크·계절 배경) ← globals.css `@theme inline` 이 참조. 새 화면도 토큰(ivory/surface/ink/seal/jade/gold …)만 사용
- 코드: lib/hsk-practice/*(순수 로직 + 클라이언트 훅), components/hsk-practice/*, app/api/hsk-practice/*
- 데이터: public/hsk-practice-data/*.json — 바꾸면 lib/hsk-practice/data.ts 의 DATA_VERSION 올리기
- 단어장은 vocabulary(/api/vocab), 연속일·XP 는 gamification_stats 와 공유. 진도는 hsk_progress.data(JSON)

## HSK 3.0 개편 작업 규칙 (2026-12)
- 3.0 관련 변경은 **모두 운영자 메뉴의 'HSK 3.0 (시범)'(features.ts `hsk30`) 뒤에 숨긴다** — 사용자가 확인한 뒤 `/hsk-admin`에서 공개한다. 기본값(운영자만)일 때 학생·교수 화면은 바뀌지 않아야 한다.
- 새 문항: questions.json 에 `"v30": true` → lib/hsk-practice/v30.ts 스위치(FeatureGate 가 '/hsk30' 공개 여부로 켬)가 목록·모의고사·세션·과제 고르기에서 거른다. 서버 API는 `getVisibilityMap().hsk30 === 'on' || getFeatureAccess().unlocked` 로 판단.
- 새 화면·표시: `useRouteVisible('/hsk30')`(components/admin/FeatureGate.tsx)로 감싼다. 기존 화면을 3.0 구성으로 바꿀 때도 같은 조건으로 분기해 옛 화면을 남겨 둔다.
- 파트 기준: lib/hsk-practice/exam30.ts (2025-12 공식 샘플 5·6급 파트표). 기존 문항 id·내용은 바꾸지 않는다(배포된 과제가 id 로 참조).
