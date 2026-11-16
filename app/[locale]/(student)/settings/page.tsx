import { getTranslations } from 'next-intl/server'
import SoundSettings from '@/components/gamification/SoundSettings'
import { Card } from '@/components/student-ui'
import JoinClassForm from '@/components/student/JoinClassForm'
import HotwordInterestPicker from '@/components/student/HotwordInterestPicker'
import ThemeSeasonSettings from '@/components/theme/ThemeSeasonSettings'
import FeedbackForm from '@/components/hsk-practice/FeedbackForm'
import LogoutButton from '@/components/auth/LogoutButton'
import ProfileNameForm from '@/components/student/ProfileNameForm'
import { Link } from '@/i18n/routing'
import { getCurrentUser } from '@/lib/auth'
import { createServerClient } from '@/lib/supabase'

/** 운영자(hsk_admins)면 운영자 화면 링크를 보여준다 */
async function isHskAdmin(): Promise<boolean> {
  const user = await getCurrentUser()
  if (!user) return false
  const { data } = await createServerClient().from('hsk_admins').select('user_id').eq('user_id', user.id).maybeSingle()
  return !!data
}

/** 내 이름(없으면 빈 문자열) */
async function myName(): Promise<string> {
  const user = await getCurrentUser()
  if (!user) return ''
  const { data } = await createServerClient().from('profiles').select('name').eq('id', user.id).maybeSingle()
  return ((data as { name?: string | null } | null)?.name ?? '').trim()
}

export default async function StudentSettingsPage() {
  const [t, admin, name] = await Promise.all([getTranslations('pages.student.settings'), isHskAdmin(), myName()])

  return (
    <main className="mx-auto w-full max-w-lg space-y-4 p-4">
      <div>
        <h1 className="text-lg font-bold text-ink">{t('title')}</h1>
        <p className="mt-0.5 text-xs text-muted">{t('subtitle')}</p>
      </div>
      <ProfileNameForm initial={name} />

      <ThemeSeasonSettings />

      <SoundSettings />

      <HotwordInterestPicker />

      {/* 수업 참여(선택) — 자기주도 학습이 기본이며, 교수자 수업은 옵션이다. */}
      <Card className="p-4 text-left">
        <h2 className="text-base font-extrabold text-ink">수업 참여</h2>
        <p className="mt-1 text-sm leading-relaxed text-bodytx">
          교수자에게 받은 초대코드가 있다면 입력해 반에 참여하세요. 없어도 혼자
          자유롭게 학습할 수 있어요.
        </p>
        <div className="mt-3">
          <JoinClassForm />
        </div>
      </Card>

      {/* 내 데이터 — 도구 탭을 정리하며 여기로 옮김 */}
      <Card className="p-4 text-left">
        <h2 className="text-base font-extrabold text-ink">내 데이터</h2>
        <p className="mt-1 text-sm leading-relaxed text-bodytx">학습 기록·단어장·오답을 파일로 내려받아 백업할 수 있어요.</p>
        <a href="/data-export" className="hsk-btn ghost mt-3 block w-full text-center">
          ⬇️ 데이터 내보내기
        </a>
      </Card>

      {/* 계정 보안 — 비밀번호가 유출됐을 때 바로 바꾸고 다른 기기 로그인을 끊을 수 있게 */}
      <Card className="p-4 text-left">
        <h2 className="text-base font-extrabold text-ink">계정 보안</h2>
        <p className="mt-1 text-sm leading-relaxed text-bodytx">
          비밀번호가 유출된 것 같다면 바로 바꿔 주세요. 바꾸면서 다른 기기의 로그인도 모두 끊을 수 있어요.
        </p>
        <a href="/change-password" className="hsk-btn ghost mt-3 block w-full text-center">
          🔒 비밀번호 변경
        </a>
      </Card>

      <FeedbackForm />

      {admin && (
        <Link href="/hsk-admin" className="hsk-btn ghost block w-full text-center">
          📊 운영자 화면 (학습 현황 · 피드백)
        </Link>
      )}

      <LogoutButton />
    </main>
  )
}
