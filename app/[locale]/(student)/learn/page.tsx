import { BookA, BookOpen, Trophy, Bookmark, Sparkles, PenLine, ClipboardList, Search, CalendarDays, Mic, SpellCheck, MessagesSquare, Users, History } from "lucide-react";
import { QuickLinks, type QuickGroup } from "@/components/student-ui";
import { loadLearnData } from "@/lib/student-dashboard";
import { getCurrentUser } from "@/lib/auth";
import { getLocale } from "next-intl/server";
import { txFor, type Tx } from "@/lib/ui-i18n";
import CardNewsRail from "./_components/CardNewsRail";
import TrendWordCard from "./_components/TrendWordCard";
import LearnEmptyState from "./_components/LearnEmptyState";
import DueAssignmentsCard from "./_components/DueAssignmentsCard";
import StudyShowcase from "./_components/StudyShowcase";
import FeaturedTaskCard from "./_components/FeaturedTaskCard";
import AdminMessageBanner from "./_components/AdminMessageBanner";
import CityWalk from "@/components/learn/CityWalk";
import { GameBannerInline } from "@/components/student/GameBanners";
import HomeGoal from "./_components/HomeGoal";
import AskAdminButton from "@/components/student/AskAdminButton";
import { getFeatureAccess, visibleLinks } from "@/lib/feature-access";
import DailyWritingCard from "@/components/hsk-practice/DailyWritingCard";

// 학습(홈) — 오늘 할 일 허브. 스펙 §3/§5.
// 인사 → GoalRing 카드 → HeroCard → 미니 2-up(과제·동료리뷰) → 카드뉴스 가로 스크롤.
// 셸(헤더/하단탭/max-420 중앙정렬)은 (student)/layout.tsx 가 담당.
// 데이터는 lib/student-dashboard.ts(loadLearnData)에서 실연동.
// 바로가기 — 예전 큰 카드 16장(과제·동료 리뷰 미니 카드 + 더 공부하기 8 + 내 기록 6)을 성격별 3묶음 작은 타일로 합쳤다.
// 단어 카드·HSK 문제는 하단 탭/왼쪽 메뉴에 있으니 뺐다.
type Tasks = { assignmentDueInDays: number | null; peerReviewCount: number } | null;
const quickGroups = (tx: Tx, tasks: Tasks): QuickGroup[] => [
  {
    title: tx("작문", "Writing", "写作"),
    links: [
      { href: "/learn/0", icon: SpellCheck, title: tx("오류 검사", "Error check", "纠错"), desc: tx("쓰고 점검 → 교수님·친구 검토", "Check, then ask for a review", "检查后请老师·同学批改"), tone: "terra" },
      { href: "/writing-review", icon: MessagesSquare, title: tx("작문 검토", "Reviews", "批改"), desc: tx("요청한 검토·검토해 줄 글", "Your requests · to review", "我的请求·待批改"), tone: "terra" },
      { href: "/peer-review", icon: Users, title: tx("동료 리뷰", "Peer review", "同伴互评"), desc: tx("친구 글 리뷰하고 XP 받기", "Review peers for XP", "互评得XP"), tone: "jade", badge: tasks && tasks.peerReviewCount > 0 ? String(tasks.peerReviewCount) : undefined },
    ],
  },
  {
    title: tx("연습", "Practice", "练习"),
    links: [
      { href: "/hsk", icon: Trophy, title: tx("실전 HSK", "HSK mock test", "HSK 实战"), desc: tx("급수·영역 골라 실전처럼", "Pick level & area, test mode", "选级别·领域，实战练习"), tone: "blue" },
      { href: "/assignments", icon: ClipboardList, title: tx("과제", "Assignments", "作业"), desc: tx("교수님이 낸 과제·HSK 문제", "From your professor", "老师布置的作业"), tone: "gold", badge: tasks?.assignmentDueInDays != null ? `D-${tasks.assignmentDueInDays}` : undefined },
      { href: "/graded-reading", icon: BookOpen, title: tx("맞춤 리딩", "Reading", "定制阅读"), desc: tx("내 약점 문법 지문", "Texts on your weak grammar", "针对弱点语法的短文"), tone: "jade" },
      { href: "/handwriting", icon: PenLine, title: tx("한자 쓰기", "Handwriting", "汉字书写"), desc: tx("획순 따라쓰기", "Stroke order", "笔顺跟写"), tone: "jade" },
      { href: "/pronunciation", icon: Mic, title: tx("발음 연습", "Pronunciation", "发音练习"), desc: tx("따라 읽고 성조 피드백", "Tone feedback", "声调反馈"), tone: "terra" },
      { href: "/weekly-suggestions", icon: Sparkles, title: tx("주간 추천", "Weekly picks", "每周推荐"), desc: tx("이번 주 맞춤 학습", "This week's plan", "本周定制学习"), tone: "gold" },
    ],
  },
  {
    title: tx("내 기록·자료", "My records", "我的记录"),
    links: [
      { href: "/vocabulary", icon: BookA, title: tx("단어장", "Wordbook", "生词本"), desc: tx("저장한 단어 복습", "Review saved words", "复习保存的单词"), tone: "blue" },
      { href: "/hsk-dictionary", icon: Search, title: tx("단어 사전", "Dictionary", "词典"), desc: tx("HSK 5·6급 검색", "Search HSK 5–6", "HSK 5·6级检索"), tone: "blue" },
      { href: "/bookmarks", icon: Bookmark, title: tx("북마크", "Bookmarks", "收藏"), desc: tx("다시 볼 문장", "Sentences to revisit", "要再看的句子"), tone: "blue" },
      { href: "/hsk-progress", icon: CalendarDays, title: tx("학습 기록", "History", "学习记录"), desc: tx("월별 그래프·급수별", "Monthly charts", "月度图表"), tone: "jade" },
      { href: "/hsk-history", icon: History, title: tx("풀이 이력", "Solve history", "做题记录"), desc: tx("보낸 풀이·과제 다시 보기", "Review sent work", "回看提交记录"), tone: "jade" },
    ],
  },
];

export default async function LearnHomePage() {
  // getCurrentUser 는 getClaims 로 로컬 검증(네트워크 왕복 없음)이라 먼저 받고,
  // 무거운 홈 데이터와 오늘의 단어 조회를 병렬로 돌려 순차 왕복을 없앤다.
  const user = await getCurrentUser();
  // 今日热词는 조사해 둔 신조어 데이터(trend.json)를 화면에서 바로 읽는다 — 서버 조회 불필요
  const data = await loadLearnData();
  const tx = txFor(await getLocale());
  const fa = await getFeatureAccess();
  const GROUPS = quickGroups(tx, data?.tasks ?? null).map((g) => ({ ...g, links: visibleLinks(g.links, fa.hiddenRoutes) }));
  const studentName = data?.studentName ?? tx("학생", "student", "同学");
  const active = data?.hasActiveClass ?? false;

  return (
    <div className="space-y-5">
      {/* 거리 산책 — 도시 랜드마크 거리를 내 아바타·다른 학생 아바타가 걷는다 */}
      <CityWalk />

      <header>
        <h1 className="text-xl font-extrabold tracking-tight text-ink">
          {tx(`안녕, ${studentName}! 👋`, `Hi, ${studentName}! 👋`, `你好，${studentName}！👋`)}
        </h1>
        <p className="mt-1 text-sm text-bodytx">
          {tx("오늘도 한 문장씩, 중국어 실력을 키워봐요.", "One sentence at a time — let's grow your Chinese today.", "今天也一句一句，提升中文水平吧。")}
        </p>
      </header>

      {/* 광고 — 좁은 화면용(넓은 PC 는 레이아웃의 오른쪽 세로 배너) */}
      <GameBannerInline />

      {/* 수업 과제로 추가된 문제 — 기한(그 주 일요일)까지 맨 앞에 */}
      {/* 아직 읽지 않은 운영자 쪽지 */}
      {user && <AdminMessageBanner userId={user.id} />}

      <FeaturedTaskCard />

      {user && <DueAssignmentsCard userId={user.id} />}

      {/* 1줄: 핵심 학습(사자성어·신조어 카드) + 今日热词(요즘 중국 신조어)를 1:1 로 나란히 — 태블릿·휴대폰은 위아래 */}
      <div className="lg:grid lg:grid-cols-2 lg:gap-5">
        <div className="min-w-0">
          <StudyShowcase part="words" />
        </div>
        {active && data && (
          // PC: 오른쪽 칸 높이 = 왼쪽(핵심 학습) 높이. 今日热词는 그 안에 꽉 차고 넘치면 안에서 스크롤
          <div className="relative mt-5 flex flex-col lg:mt-0">
            <div className="flex flex-1 flex-col lg:absolute lg:inset-0">
              <TrendWordCard />
            </div>
          </div>
        )}
      </div>

      {/* 2줄: 오늘의 작문(넓게) — 휴대폰은 그 아래 오늘의 목표(PC·태블릿은 왼쪽 메뉴 위로 간다) */}
      {active && data ? (
        <div className="space-y-5">
          <DailyWritingCard />
          <HomeGoal streakDays={data.streakDays} gems={data.gems} />
        </div>
      ) : (
        <LearnEmptyState />
      )}

      {/* 3줄: 오늘의 문법(카드뉴스) + 오른쪽 문법 노트 8편 */}
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-5">
        <div className="min-w-0">
          <StudyShowcase part="grammar" />
        </div>
        <div className="mt-5 lg:mt-0">
          <StudyShowcase part="grammarNote" />
        </div>
      </div>

      {active && data && !fa.hiddenKeys.includes("cardnews") && data.cardNews.length > 0 && <CardNewsRail items={data.cardNews} />}

      {/* 바로가기 — 맨 아래 전체 폭. PC·태블릿은 스크롤해도 화면 아래에 붙어 계속 보인다 */}
      <QuickLinks title={tx("바로가기", "Shortcuts", "快捷入口")} groups={GROUPS} dock />

      {/* 오른쪽 아래 '?' — 운영자에게 바로 건의 */}
      <AskAdminButton />
    </div>
  );
}
