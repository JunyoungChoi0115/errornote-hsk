import { getLocale, getTranslations } from "next-intl/server";
import { txFor } from "@/lib/ui-i18n";
import { Link } from "@/i18n/routing";
import { Bell } from "lucide-react";
import { createServerClient } from "@/lib/supabase";
import { getAuthContext, getCurrentUser } from "@/lib/auth";
import StudentSoundShell from "@/components/gamification/StudentSoundShell";
import StudentShellWidth, { DeskContent } from "@/components/student/StudentShellWidth";
import SideNav, { type SideItem } from "@/components/student/SideNav";
import ViewModeToggle from "@/components/student/ViewModeToggle";
import ProfileMenu from "@/components/student-ui/ProfileMenu";
import SelectionWordbook from "@/components/hsk-practice/SelectionWordbook";
import Companion from "@/components/gamification/Companion";
import HeaderAvatar from "@/components/avatar/HeaderAvatar";
import CompanionGlyph from "@/components/gamification/CompanionGlyph";
import { companionStage, companionEmoji } from "@/lib/companion";
import { BottomNav, StatChip } from "@/components/student-ui";
import FeatureGate from "@/components/admin/FeatureGate";
import { getFeatureAccess, visibleLinks } from "@/lib/feature-access";

const SIDE_MAIN: SideItem[] = [
  { href: "/learn", label: ["학습", "Learn", "学习"] },
  { href: "/hsk-study", label: ["단어", "Words", "单词"] },
  { href: "/hsk-practice", label: ["문제", "Quiz", "练习题"] },
  { href: "/errors", label: ["오류", "Errors", "错误"] },
  { href: "/growth", label: ["성장", "Growth", "成长"] },
];
const SIDE_MORE: SideItem[] = [
  { href: "/hsk", label: ["실전 HSK", "HSK mock test", "HSK 实战"] },
  { href: "/learn/0", label: ["작문 오류 검사", "Writing check", "作文纠错"] },
  { href: "/writing-review", label: ["작문 검토", "Writing reviews", "作文批改"] },
  { href: "/assignments", label: ["과제", "Assignments", "作业"] },
  { href: "/vocabulary", label: ["단어장", "Wordbook", "生词本"] },
  { href: "/hsk-dictionary", label: ["단어 사전", "Dictionary", "单词词典"] },
  { href: "/gacha", label: ["아바타 꾸미기", "Avatar", "装扮"] },
];

interface GameStats {
  level: 1 | 2 | 3 | 4;
  xp: number;
  streak_days: number;
  mastery_points: number;
}

interface BadgeRow {
  badge_type: string;
}

async function loadStats(): Promise<GameStats | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  const supabase = createServerClient();
  const { data } = await supabase
    .from("gamification_stats")
    .select("level, xp, streak_days, mastery_points")
    .eq("student_id", user.id)
    .maybeSingle();
  return (data as GameStats | null) ?? null;
}

/** 안 읽은 알림 수(🔔 배지) */
async function loadUnread(): Promise<number> {
  const user = await getCurrentUser();
  if (!user) return 0;
  const { count } = await createServerClient()
    .from("in_app_notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .is("read_at", null);
  return count ?? 0;
}

async function loadEarnedBadgeIds(): Promise<string[]> {
  const user = await getCurrentUser();
  if (!user) return [];
  const supabase = createServerClient();
  const { data } = await supabase
    .from("badges")
    .select("badge_type")
    .eq("student_id", user.id);
  const rows = (data as BadgeRow[] | null) ?? [];
  return rows.map((r) => r.badge_type);
}

// 학생 셸 — 모바일 퍼스트(max 420px 중앙) + 하단 4탭(스펙 §3/§7).
// 상단 22개 가로 메뉴는 폐기, 사운드/게임화 사이드이펙트는 StudentSoundShell 로 유지.
export default async function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [stats, earnedBadgeIds, t, fa, unread] = await Promise.all([
    loadStats(),
    loadEarnedBadgeIds(),
    getTranslations("pages.components.companion"),
    getFeatureAccess(),
    loadUnread().catch(() => 0),
  ]);
  const ctx = await getAuthContext();
  const professorPreview = ctx?.role === "professor";

  const streakDays = stats?.streak_days ?? 0;
  const stage = companionStage(stats?.mastery_points ?? 0);
  const companionSubtitle =
    streakDays > 0 ? t("streak", { days: streakDays }) : t("welcome");

  return (
    <StudentSoundShell
      level={stats?.level ?? null}
      streakDays={stats?.streak_days ?? null}
      earnedBadgeIds={earnedBadgeIds}
    >
      <div className="student-shell min-h-dvh text-ink">
        <StudentShellWidth>
          <header className="sticky top-0 z-30 flex items-center gap-2 hsk-glass border-b border-hairline px-4 py-3">
            {/* 로고 → 첫 화면(소개 페이지). 로그인 상태는 유지되고, 소개 페이지의 '로그인'을 누르면 바로 학습 홈으로 */}
            <Link
              href="/"
              title="첫 화면으로"
              className="text-base font-extrabold tracking-tight text-ink"
            >
              error<span className="text-blue">note</span>
            </Link>
            <HeaderAvatar />
            <Companion
              emoji={companionEmoji(stage)}
              icon={<CompanionGlyph stage={stage} />}
              title={t(`stage${stage}`)}
              subtitle={companionSubtitle}
              ariaLabel={t("ariaLabel")}
            />
            <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
              <ViewModeToggle />
              <StatChip type="flame" value={stats?.streak_days ?? 0} />
              <Link
                href="/notifications/inbox"
                aria-label={txFor(await getLocale())("알림", "Notifications", "通知")}
                className="relative flex h-9 w-9 items-center justify-center rounded-full border border-hairline bg-surface text-bodytx"
              >
                <Bell size={18} aria-hidden />
                {unread > 0 && (
                  <span className="absolute -right-1 -top-1 min-w-[18px] rounded-full bg-seal px-1 text-center text-[10.5px] font-bold leading-[18px] text-white">
                    {unread > 9 ? "9+" : unread}
                  </span>
                )}
              </Link>
              {/* 설정·언어·로그아웃은 👤 메뉴 안으로 */}
              <ProfileMenu />
            </div>
          </header>

          {professorPreview && (
            <div className="flex items-center gap-2 border-b border-gold/40 bg-gold/15 px-4 py-2 text-[12.5px] text-ink">
              <span>👀 교수자 미리보기 — 학생에게 보이는 화면이에요.</span>
              <a href="/dashboard" className="ml-auto shrink-0 font-bold underline">
                교수 화면으로
              </a>
            </div>
          )}
          <div className="flex flex-1 md:gap-6 md:px-5">
            <SideNav main={visibleLinks(SIDE_MAIN, fa.hiddenRoutes)} more={visibleLinks(SIDE_MORE, fa.hiddenRoutes)} />
            <main className="min-w-0 flex-1 px-4 pb-[90px] pt-4 md:px-0 md:pb-12 md:pt-5">
              <FeatureGate hiddenRoutes={fa.hiddenRoutes} adminOnlyRoutes={fa.adminOnlyRoutes} isAdmin={fa.unlocked} canUnlock={fa.isAdmin && !fa.unlocked}>
                <DeskContent>{children}</DeskContent>
              </FeatureGate>
            </main>
          </div>

          <BottomNav />
          {/* 어디서든 중국어를 드래그하면 뜻·병음 팝업 + 내 단어장에 담기 */}
          <SelectionWordbook />
        </StudentShellWidth>
      </div>
    </StudentSoundShell>
  );
}
