import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient, type CookieOptions } from '@supabase/ssr'
import createIntlMiddleware from 'next-intl/middleware'
import type { Database } from '@/types/database'
import { routing } from '@/i18n/routing'
import { ROLE_COOKIE, roleCookieOptions } from '@/lib/role-cookie'
import { isExpiredGuestClaims } from '@/lib/guest'

type CookieToSet = { name: string; value: string; options: CookieOptions }

const intlMiddleware = createIntlMiddleware(routing)

// 로컬 경로 기준(prefix 제거 후) 의 역할별 가드 경로
const STUDENT_PREFIXES = [
  '/learn',
  '/errors',
  '/vocabulary',
  '/bookmarks',
  '/quiz',
  '/translate',
  '/analyze-url',
  '/progress',
  '/goals',
  '/badges',
  '/portfolio',
  '/cardnews',
  '/assignments',
  '/peer-review',
  '/pronunciation',
  '/notifications',
  '/data-export',
  // HSK 대비 사이트 통합(2026-11)
  '/hsk-study',
  '/hotword-practice',
  '/daily-writing',
  '/cards',
  '/hsk-practice',
  '/hsk-dictionary',
  '/hsk-progress',
  '/idioms',
  '/trends',
  '/grammar',
  '/friends',
  // 작문 검토(교수자·동료) — 교수도 열 수 있다(학생 화면 미리보기와 같은 규칙)
  '/writing-review',
  // '/hsk-admin' 은 교수 계정 운영자도 열 수 있게 가드에서 뺐다(API 가 hsk_admins 로 막는다).
]

const PROFESSOR_PREFIXES = ['/dashboard', '/classes', '/marketplace', '/hsk-assign']

const AUTH_PAGES = ['/login', '/signup']

// 교수자 화면은 한국어로만 — 다른 언어 주소로 들어오면 한국어 주소로 보내고 언어 쿠키를 ko 로 맞춘다
const KO_ONLY_PREFIXES = [
  '/dashboard',
  '/classes',
  '/hsk-assign',
  '/inbox',
  '/live-class',
  '/marketplace',
  '/reports',
  '/settings/api-keys',
  '/settings/lti',
]
const LOCALE_COOKIE = 'NEXT_LOCALE'

// 역할(student/professor)은 프로필 테이블에만 있어 매 요청 DB 왕복을 유발했다.
// 라우팅 가드는 보안 경계가 아니라(실 데이터는 RLS+requireAuth 가 지킨다) UX 라우팅이므로,
// 역할을 짧은 수명 쿠키(lib/role-cookie)에 캐시해 보호 라우트 이동마다 profiles 를 다시 읽지 않는다.

function hasPrefix(pathname: string, prefixes: string[]) {
  return prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`))
}

function stripLocale(pathname: string): { locale: string; rest: string } {
  const segments = pathname.split('/').filter(Boolean)
  const first = segments[0]
  if (first && (routing.locales as readonly string[]).includes(first)) {
    return {
      locale: first,
      rest: segments.length > 1 ? '/' + segments.slice(1).join('/') : '/',
    }
  }
  return { locale: routing.defaultLocale, rest: pathname }
}

function localize(locale: string, path: string): string {
  if (locale === routing.defaultLocale) return path
  return `/${locale}${path === '/' ? '' : path}`
}

const isAuthCookie = (name: string) => name.startsWith('sb-') && name.includes('-auth-token')

/** 만료된 게스트의 로그인 쿠키를 지운다 */
function clearSession(request: NextRequest, response: NextResponse): NextResponse {
  for (const { name } of request.cookies.getAll()) {
    if (isAuthCookie(name)) response.cookies.delete(name)
  }
  response.cookies.delete(ROLE_COOKIE)
  return response
}

/** API 요청은 만료된 게스트인지만 확인한다(그 밖의 인증은 각 라우트가 한다) */
async function guardApi(request: NextRequest): Promise<NextResponse> {
  if (!request.cookies.getAll().some((c) => isAuthCookie(c.name))) return NextResponse.next()

  let refreshed: CookieToSet[] = []
  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet: CookieToSet[]) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          refreshed = cookiesToSet
        },
      },
    }
  )
  const { data } = await supabase.auth.getClaims()

  if (!isExpiredGuestClaims(data?.claims)) {
    const res = NextResponse.next({ request })
    refreshed.forEach(({ name, value, options }) => res.cookies.set(name, value, options))
    return res
  }

  // 만료된 게스트가 QR 을 다시 찍은 경우 — 예전 로그인을 떼고 새 게스트를 만들게 한다
  if (request.nextUrl.pathname === '/api/auth/guest') {
    request.cookies.getAll().filter((c) => isAuthCookie(c.name)).forEach((c) => request.cookies.delete(c.name))
    return NextResponse.next({ request })
  }
  return clearSession(
    request,
    NextResponse.json({ error: '게스트 체험 시간이 끝났어요', code: 'guest_expired' }, { status: 401 })
  )
}

// Next.js 16: `middleware.ts`/`middleware` 는 deprecated → `proxy.ts`/`proxy` 로 이전.
// 동작은 동일(요청마다 실행되는 엣지 함수). config.matcher 도 그대로 적용된다.
// https://nextjs.org/docs/messages/middleware-to-proxy
export async function proxy(request: NextRequest) {
  // LMS API — API key 인증 전용. 세션/로케일 proxy 모두 건너뜀.
  if (request.nextUrl.pathname.startsWith('/api/lms/')) {
    return NextResponse.next()
  }
  if (request.nextUrl.pathname.startsWith('/api/')) {
    return guardApi(request)
  }

  // 0. 교수자 화면은 한국어 고정
  {
    const pre = stripLocale(request.nextUrl.pathname)
    if (hasPrefix(pre.rest, KO_ONLY_PREFIXES)) {
      if (pre.locale !== routing.defaultLocale) {
        const url = request.nextUrl.clone()
        url.pathname = pre.rest
        const res = NextResponse.redirect(url)
        res.cookies.set(LOCALE_COOKIE, routing.defaultLocale, { path: '/', sameSite: 'lax' })
        return res
      }
      // 접두사 없는 주소는 언어 쿠키 때문에 다른 언어로 넘어가지 않게 이번 요청만 ko 로 본다
      request.cookies.set(LOCALE_COOKIE, routing.defaultLocale)
    }
  }

  // 1. next-intl 미들웨어 먼저 실행 — 로케일 탐지·정규화·쿠키 세팅
  const intlResponse = intlMiddleware(request)

  // intl 이 로케일 재작성을 위해 redirect 를 반환하면 그대로 따름
  if (intlResponse.status >= 300 && intlResponse.status < 400) {
    return intlResponse
  }

  // 2. 인증·역할 가드 — 로케일 prefix 를 제거한 경로로 매칭
  let response = intlResponse

  const { locale, rest } = stripLocale(request.nextUrl.pathname)
  const isStudentRoute = hasPrefix(rest, STUDENT_PREFIXES)
  const isProfessorRoute = hasPrefix(rest, PROFESSOR_PREFIXES)
  const isAuthPage = AUTH_PAGES.includes(rest)

  // 공개 경로(보호/인증 페이지 아님)는 인증 확인이 불필요 → getClaims(네트워크 JWKS 검증) 자체를
  // 건너뛰어 모든 공개 요청의 미들웨어 지연을 없앤다. 세션 토큰 갱신은 보호 라우트/인증 페이지
  // 진입 시 수행되므로 UX 영향 없음.
  if (!isStudentRoute && !isProfessorRoute && !isAuthPage) {
    return response
  }

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet: CookieToSet[]) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          response = NextResponse.next({ request })
          // next-intl 응답의 헤더·쿠키를 유지
          intlResponse.headers.forEach((v, k) => {
            if (k.toLowerCase().startsWith('x-')) response.headers.set(k, v)
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // getClaims: 비대칭 서명키를 로컬(WebCrypto)로 검증 → GoTrue 네트워크 왕복 제거.
  // 만료 토큰은 내부 getSession 이 갱신하고, setAll 훅이 응답 쿠키를 유지한다.
  const { data: claimsData } = await supabase.auth.getClaims()
  const userId =
    typeof claimsData?.claims?.sub === 'string' ? claimsData.claims.sub : null

  // 12시간이 지난 게스트는 로그아웃시키고 로그인 화면으로
  if (userId && isExpiredGuestClaims(claimsData?.claims)) {
    const url = request.nextUrl.clone()
    url.pathname = localize(locale, '/login')
    url.search = ''
    // 이미 로그인 화면이면 다시 보내지 않고 쿠키만 지운다
    return clearSession(request, rest === '/login' ? response : NextResponse.redirect(url))
  }

  if (!userId && (isStudentRoute || isProfessorRoute)) {
    const url = request.nextUrl.clone()
    url.pathname = localize(locale, '/login')
    url.searchParams.set('redirect', request.nextUrl.pathname)
    return NextResponse.redirect(url)
  }

  // 역할은 보호 라우트/인증 페이지에서만 필요. 쿠키 캐시 우선, 없을 때만 profiles 1회 조회.
  let role: 'student' | 'professor' | null = null
  let roleFetchedFromDb = false
  if (userId && (isAuthPage || isStudentRoute || isProfessorRoute)) {
    const cached = request.cookies.get(ROLE_COOKIE)?.value
    if (cached === 'student' || cached === 'professor') {
      role = cached
    } else {
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', userId)
        .maybeSingle()
      role =
        profile?.role === 'professor'
          ? 'professor'
          : profile?.role === 'student'
            ? 'student'
            : null
      roleFetchedFromDb = role !== null
    }
  }

  // DB 에서 새로 읽은 역할만 쿠키에 실어 다음 이동의 왕복을 없앤다.
  const attachRole = (res: NextResponse): NextResponse => {
    if (roleFetchedFromDb && role) {
      res.cookies.set(ROLE_COOKIE, role, roleCookieOptions())
    }
    return res
  }

  if (userId && isAuthPage) {
    const url = request.nextUrl.clone()
    url.pathname = localize(locale, role === 'professor' ? '/dashboard' : '/learn')
    url.search = ''
    return attachRole(NextResponse.redirect(url))
  }

  if (userId && (isStudentRoute || isProfessorRoute)) {
    // 반대 역할일 때만 리디렉트한다. role 미해결(프로필 없음/조회 실패) 시엔 어느 쪽으로도
    // 보내지 않는다 — 과거 무한 리디렉트(ERR_TOO_MANY_REDIRECTS) 방지.
    // 교수자는 학생 화면도 미리 볼 수 있다(2026-11-12) — 학생 → 교수 화면만 막는다.
    if (isProfessorRoute && role === 'student') {
      const url = request.nextUrl.clone()
      url.pathname = localize(locale, '/learn')
      return attachRole(NextResponse.redirect(url))
    }
  }

  return attachRole(response)
}

export const config = {
  matcher: [
    // Next 내부·API·확장자 있는 정적 파일(.png/.mp4/.ttf/.json/.html 등) 전부 제외.
    // 나머지(확장자 없는 페이지 경로)에만 로케일/인증 미들웨어 적용.
    // 이전 패턴은 manifest.json·sw.js·루트 icon-*.png·sounds/ 만 제외해
    // /video/·/icons/·/fonts/·/offline.html 등 하위 정적 자산이 미들웨어에
    // 가로채여 404 났다(예: 히어로 영상 미표시). 점(.) 포함 경로를 일괄 제외해 해결.
    '/((?!_next/static|_next/image|api/|.*\\..*).*)',
    // 만료된 게스트 차단용 — guardApi 만 실행된다.
    // 자료 업로드(corpus)는 제외: proxy 를 거치면 본문이 10MB 에서 잘린다(게스트는 못 쓰는 교수 기능).
    '/api/((?!corpus).*)',
  ],
}
