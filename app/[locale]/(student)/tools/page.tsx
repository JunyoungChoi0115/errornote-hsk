import { ScanText, Sparkles, Mic, Link2, Languages, FolderOpen, Download, Radio, BookOpenText, Flame, Library, Search, CalendarDays, Users, NotebookPen } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { createServerClient } from "@/lib/supabase";
import { HubGrid, type HubLink } from "@/components/student-ui";
import ToolCard, { type Tool } from "./_components/ToolCard";
import { getLocale } from "next-intl/server";
import { txFor, type Tx } from "@/lib/ui-i18n";

// HSK 대비 사이트(hskpractice100)에서 옮긴 학습 코너
const hskLinks = (tx: Tx): HubLink[] => [
  { href: "/idioms", icon: Library, title: tx("사자성어", "Idioms", "成语"), desc: tx("2030 실전 100선", "100 everyday idioms", "实用成语 100 条"), tone: "terra" },
  { href: "/trends", icon: Flame, title: tx("신조어", "Buzzwords", "新词"), desc: tx("요즘 중국어 표현", "Trending Chinese", "当下流行中文"), tone: "gold" },
  { href: "/grammar", icon: BookOpenText, title: tx("문법 노트", "Grammar notes", "语法笔记"), desc: tx("문장성분 8편", "8 lessons on sentence parts", "句子成分 8 篇"), tone: "jade" },
  { href: "/hsk-dictionary", icon: Search, title: tx("단어 사전", "Dictionary", "单词词典"), desc: tx("HSK 5·6급 검색", "Search HSK 5–6", "HSK 5·6级检索"), tone: "blue" },
  { href: "/hsk-progress", icon: CalendarDays, title: tx("학습 기록", "Study history", "学习记录"), desc: tx("월별 그래프·급수별", "Monthly charts · by level", "月度图表·分级别"), tone: "jade" },
  { href: "/friends", icon: Users, title: tx("친구 비교", "Friends", "好友对比"), desc: tx("이번 주 학습 순위", "This week's ranking", "本周学习排名"), tone: "gold" },
];

const moreTools = (tx: Tx): HubLink[] => [
  { href: "/quiz-mistakes", icon: NotebookPen, title: tx("오답 노트", "Mistake notebook", "错题本"), desc: tx("틀린 퀴즈 다시 보기", "Review missed quizzes", "重看答错的测验"), tone: "terra" },
  { href: "/translate", icon: Languages, title: tx("번역 비교", "Translation compare", "翻译对比"), desc: tx("여러 번역 엔진 대조", "Compare translation engines", "对照多个翻译引擎"), tone: "blue" },
  { href: "/portfolio", icon: FolderOpen, title: tx("포트폴리오", "Portfolio", "作品集"), desc: tx("내 글 모아보기", "All my writing", "我的作文合集"), tone: "blue" },
  { href: "/live", icon: Radio, title: tx("실시간 수업", "Live class", "实时课堂"), desc: tx("진행 중인 수업 참여", "Join an ongoing class", "参加进行中的课堂"), tone: "terra" },
  { href: "/data-export", icon: Download, title: tx("데이터 내보내기", "Export data", "导出数据"), desc: tx("학습 기록 백업", "Back up your records", "备份学习记录"), tone: "blue" },
];

// 도구 허브 — 오류검사 / 발음연습 / URL분석 3종(스펙 §3 도구 탭, §5).
// href 는 기존 학생 라우트로 연결. 각 카드의 사용량(meta)은 본인 활동 집계로 실연동.

/** 본인 도구 사용량 집계(없으면 0). 인증 세션 필요 — 서버에서만 호출. */
async function loadToolUsage(): Promise<{
  errors: number;
  pronunciation: number;
  urls: number;
}> {
  const supabase = createServerClient();
  const user = await getCurrentUser();
  if (!user) return { errors: 0, pronunciation: 0, urls: 0 };

  const [errorsRes, pronRes, urlRes] = await Promise.all([
    supabase
      .from("error_cards")
      .select("id", { count: "exact", head: true })
      .eq("student_id", user.id),
    supabase
      .from("pronunciation_sessions")
      .select("id", { count: "exact", head: true })
      .eq("student_id", user.id),
    supabase
      .from("url_analysis_logs")
      .select("id", { count: "exact", head: true })
      .eq("student_id", user.id),
  ]);

  return {
    errors: errorsRes.count ?? 0,
    pronunciation: pronRes.count ?? 0,
    urls: urlRes.count ?? 0,
  };
}

export default async function ToolsPage() {
  const usage = await loadToolUsage();
  const tx = txFor(await getLocale());
  const HSK_LINKS = hskLinks(tx);
  const MORE_TOOLS = moreTools(tx);

  const tools: Tool[] = [
    {
      href: "/learn",
      icon: ScanText,
      title: tx("오류 검사", "Error check", "错误检查"),
      desc: tx("작성한 중국어 문장을 붙여넣으면 오류를 찾아 교정해 드려요.", "Paste Chinese you wrote and we'll find and fix errors.", "粘贴你写的中文句子，帮你找出错误并纠正。"),
      cta: tx("검사 시작", "Start check", "开始检查"),
      meta: usage.errors > 0 ? tx(`지금까지 ${usage.errors}건 교정`, `${usage.errors} corrected so far`, `已纠正 ${usage.errors} 条`) : undefined,
    },
    {
      href: "/quick-ask",
      icon: Sparkles,
      title: tx("이거 자연스러워?", "Does this sound natural?", "这样说自然吗？"),
      desc: tx("중국어 문장이 자연스러운지 원어민 친구처럼 즉답해 드려요.", "Get an instant native-style answer on whether your sentence sounds natural.", "像母语朋友一样即时告诉你句子是否自然。"),
      cta: tx("물어보기", "Ask", "提问"),
    },
    {
      href: "/pronunciation",
      icon: Mic,
      title: tx("발음 연습", "Pronunciation", "发音练习"),
      desc: tx("문장을 따라 읽고 성조·발음 피드백을 받아보세요.", "Read sentences aloud and get tone and pronunciation feedback.", "跟读句子，获得声调·发音反馈。"),
      cta: tx("연습 시작", "Start practice", "开始练习"),
      meta: usage.pronunciation > 0 ? tx(`${usage.pronunciation}회 연습`, `${usage.pronunciation} sessions`, `练习 ${usage.pronunciation} 次`) : undefined,
    },
    {
      href: "/analyze-url",
      icon: Link2,
      title: tx("URL 분석", "URL analysis", "URL 分析"),
      desc: tx("중국어 웹페이지 주소를 넣으면 핵심 표현을 정리해 드려요.", "Enter a Chinese web page URL to get its key expressions.", "输入中文网页地址，帮你整理核心表达。"),
      cta: tx("분석 시작", "Start analysis", "开始分析"),
      meta: usage.urls > 0 ? tx(`${usage.urls}회 분석`, `${usage.urls} analyzed`, `分析 ${usage.urls} 次`) : undefined,
    },
  ];

  return (
    <section className="space-y-3">
      <div>
        <h1 className="text-lg font-extrabold text-ink">{tx("도구", "Tools", "工具")}</h1>
        <p className="mt-0.5 text-xs text-muted">{tx("학습에 필요한 유틸리티 모음", "Utilities for your study", "学习所需的实用工具")}</p>
      </div>

      {tools.map((tool) => (
        <ToolCard key={tool.href} tool={tool} />
      ))}

      <HubGrid title={tx("HSK 학습", "HSK study", "HSK 学习")} links={HSK_LINKS} />

      <HubGrid title={tx("더 많은 도구", "More tools", "更多工具")} links={MORE_TOOLS} />
    </section>
  );
}
