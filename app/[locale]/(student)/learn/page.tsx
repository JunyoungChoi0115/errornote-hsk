import { BookA, BookOpen, Bookmark, Target, Sparkles, PenLine, Layers, PencilLine, ClipboardList, Search, CalendarDays, Mic, SpellCheck, MessagesSquare } from "lucide-react";
import { HubGrid, type HubLink } from "@/components/student-ui";
import { loadLearnData } from "@/lib/student-dashboard";
import { getCurrentUser } from "@/lib/auth";
import { getLocale } from "next-intl/server";
import { txFor, type Tx } from "@/lib/ui-i18n";
import CardNewsRail from "./_components/CardNewsRail";
import GoalCard from "./_components/GoalCard";
import TrendWordCard from "./_components/TrendWordCard";
import HskEntryCard from "./_components/HskEntryCard";
import LearnEmptyState from "./_components/LearnEmptyState";
import MiniGrid from "./_components/MiniGrid";
import DueAssignmentsCard from "./_components/DueAssignmentsCard";
import StudyShowcase from "./_components/StudyShowcase";
import FeaturedTaskCard from "./_components/FeaturedTaskCard";
import AdminMessageBanner from "./_components/AdminMessageBanner";
import CityWalk from "@/components/learn/CityWalk";
import { getFeatureAccess, visibleLinks } from "@/lib/feature-access";
import DailyWritingCard from "@/components/hsk-practice/DailyWritingCard";

// 학습(홈) — 오늘 할 일 허브. 스펙 §3/§5.
// 인사 → GoalRing 카드 → HeroCard → 미니 2-up(과제·동료리뷰) → 카드뉴스 가로 스크롤.
// 셸(헤더/하단탭/max-420 중앙정렬)은 (student)/layout.tsx 가 담당.
// 데이터는 lib/student-dashboard.ts(loadLearnData)에서 실연동.
// 바로가기 — 성격별 두 묶음. 사자성어·신조어·문법 노트는 위 '핵심 학습' 카드로 따로 내세운다.
const studyLinks = (tx: Tx): HubLink[] => [
  { href: "/hsk-study", icon: Layers, title: tx("단어 카드", "Word cards", "单词卡"), desc: tx("HSK 5·6급 간격 반복", "HSK 5–6 spaced repetition", "HSK 5·6级间隔重复"), tone: "blue" },
  { href: "/hsk-practice", icon: PencilLine, title: tx("HSK 문제", "HSK quiz", "HSK 练习题"), desc: tx("유형별·모의고사", "By type · mock exam", "分题型·模拟考试"), tone: "blue" },
  { href: "/learn/0", icon: SpellCheck, title: tx("작문 오류 검사", "Writing check", "作文纠错"), desc: tx("쓰고 점검 → 교수님·친구 검토", "Check, then ask for a review", "检查后请老师·同学批改"), tone: "terra" },
  { href: "/writing-review", icon: MessagesSquare, title: tx("작문 검토", "Writing reviews", "作文批改"), desc: tx("요청한 검토·검토해 줄 글", "Your requests · to review", "我的请求·待批改"), tone: "terra" },
  { href: "/assignments", icon: ClipboardList, title: tx("과제", "Assignments", "作业"), desc: tx("교수님이 낸 과제·HSK 문제", "From your professor · HSK sets", "老师布置的作业·HSK 题"), tone: "gold" },
  { href: "/graded-reading", icon: BookOpen, title: tx("맞춤 리딩", "Graded reading", "定制阅读"), desc: tx("내 약점 문법 지문", "Texts on your weak grammar", "针对弱点语法的短文"), tone: "jade" },
  { href: "/handwriting", icon: PenLine, title: tx("한자 쓰기", "Handwriting", "汉字书写"), desc: tx("획순 따라쓰기 연습", "Stroke-order practice", "笔顺跟写练习"), tone: "jade" },
  { href: "/pronunciation", icon: Mic, title: tx("발음 연습", "Pronunciation", "发音练习"), desc: tx("따라 읽고 성조 피드백", "Read aloud · tone feedback", "跟读·声调反馈"), tone: "terra" },
];
const recordLinks = (tx: Tx): HubLink[] => [
  { href: "/vocabulary", icon: BookA, title: tx("단어장", "Wordbook", "生词本"), desc: tx("저장한 단어 복습", "Review saved words", "复习保存的单词"), tone: "blue" },
  { href: "/hsk-dictionary", icon: Search, title: tx("단어 사전", "Dictionary", "单词词典"), desc: tx("HSK 5·6급 검색", "Search HSK 5–6", "HSK 5·6级检索"), tone: "blue" },
  { href: "/bookmarks", icon: Bookmark, title: tx("북마크", "Bookmarks", "收藏"), desc: tx("다시 볼 문장", "Sentences to revisit", "要再看的句子"), tone: "blue" },
  { href: "/hsk-progress", icon: CalendarDays, title: tx("학습 기록", "Study history", "学习记录"), desc: tx("월별 그래프·급수별", "Monthly charts · by level", "月度图表·分级别"), tone: "jade" },
  { href: "/goals", icon: Target, title: tx("목표", "Goals", "目标"), desc: tx("학습 목표 관리", "Manage study goals", "管理学习目标"), tone: "jade" },
  { href: "/weekly-suggestions", icon: Sparkles, title: tx("주간 추천", "Weekly picks", "每周推荐"), desc: tx("이번 주 맞춤 학습", "This week's plan", "本周定制学习"), tone: "gold" },
];

export default async function LearnHomePage() {
  // getCurrentUser 는 getClaims 로 로컬 검증(네트워크 왕복 없음)이라 먼저 받고,
  // 무거운 홈 데이터와 오늘의 단어 조회를 병렬로 돌려 순차 왕복을 없앤다.
  const user = await getCurrentUser();
  // 今日热词는 조사해 둔 신조어 데이터(trend.json)를 화면에서 바로 읽는다 — 서버 조회 불필요
  const data = await loadLearnData();
  const tx = txFor(await getLocale());
  const fa = await getFeatureAccess();
  const STUDY_LINKS = visibleLinks(studyLinks(tx), fa.hiddenRoutes);
  const RECORD_LINKS = visibleLinks(recordLinks(tx), fa.hiddenRoutes);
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

      {/* 수업 과제로 추가된 문제 — 기한(그 주 일요일)까지 맨 앞에 */}
      {/* 아직 읽지 않은 운영자 쪽지 */}
      {user && <AdminMessageBanner userId={user.id} />}

      <FeaturedTaskCard />

      {user && <DueAssignmentsCard userId={user.id} />}

      {/* 핵심 학습 — 사자성어 · 신조어 · 문법 노트를 맨 앞에 */}
      <StudyShowcase />

      {active && data ? (
        // 데스크톱: 참조 레퍼런스의 2컬럼(좌 실전HSK+今日热词 / 우 목표·학습·과제·바로가기).
        // 모바일: 단일 컬럼으로 자연 스택(좌 컬럼 → 우 컬럼 순).
        <div className="lg:grid lg:grid-cols-[minmax(320px,380px)_minmax(0,1fr)] lg:items-start lg:gap-5">
          {/* 좌측 — 실전 HSK · 今日热词 */}
          <div className="flex flex-col gap-5">
            <HskEntryCard chapterId={data.today.chapterId} />
            <TrendWordCard />
          </div>

          {/* 우측(중앙) — 기존 대시보드 */}
          <div className="mt-5 space-y-4 lg:mt-0">
            {/* 오늘의 목표: 작문 1편 · HSK 문제 10문항 · 단어 카드 10장 (무료 학습 기준) */}
            <GoalCard streakDays={data.streakDays} gems={data.gems} />

            {/* 오늘의 학습 → 오늘의 작문(날마다 바뀌는 주제로 단문 연습) */}
            <DailyWritingCard />

            <MiniGrid tasks={data.tasks} chapterId={data.today.chapterId} />

            <HubGrid title={tx("더 공부하기", "More practice", "更多练习")} links={STUDY_LINKS} />
            <HubGrid title={tx("내 기록·자료", "My records", "我的记录")} links={RECORD_LINKS} />

            {!fa.hiddenKeys.includes("cardnews") && data.cardNews.length > 0 && <CardNewsRail items={data.cardNews} />}
          </div>
        </div>
      ) : (
        <>
          <LearnEmptyState />
          <HubGrid title={tx("더 공부하기", "More practice", "更多练习")} links={STUDY_LINKS} />
          <HubGrid title={tx("내 기록·자료", "My records", "我的记录")} links={RECORD_LINKS} />
        </>
      )}
    </div>
  );
}
