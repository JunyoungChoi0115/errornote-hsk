"use client";
import { Link, usePathname } from "@/i18n/routing";
import { useTx } from "@/lib/ui-i18n";
import {
  AlertCircle,
  BookA,
  ClipboardList,
  Home,
  Layers,
  MessagesSquare,
  PencilLine,
  Search,
  Shirt,
  SpellCheck,
  TrendingUp,
  Trophy,
  type LucideIcon, Sparkles } from "lucide-react";

// PC·태블릿 왼쪽 메뉴 — 하단 탭(모바일)과 같은 5개 + 자주 쓰는 바로가기.
// 숨김 처리된 기능은 레이아웃(서버)이 걸러서 href 목록으로 넘긴다.
const ICONS: Record<string, LucideIcon> = {
  "/learn": Home,
  "/hsk-study": Layers,
  "/hsk-practice": PencilLine,
  "/errors": AlertCircle,
  "/growth": TrendingUp,
  "/hsk": Trophy,
  "/learn/0": SpellCheck,
  "/writing-review": MessagesSquare,
  "/assignments": ClipboardList,
  "/vocabulary": BookA,
  "/hsk-dictionary": Search,
  "/gacha": Shirt,
  "/hsk30": Sparkles,
};

export type SideItem = { href: string; label: [string, string, string] };

export default function SideNav({ main, more }: { main: SideItem[]; more: SideItem[] }) {
  const pathname = usePathname();
  const tx = useTx();
  const item = (it: SideItem) => {
    const active = it.href === "/learn" ? pathname === "/learn" : pathname === it.href || pathname.startsWith(`${it.href}/`);
    const Icon = ICONS[it.href] ?? Home;
    return (
      <Link
        key={it.href}
        href={it.href}
        aria-current={active ? "page" : undefined}
        className={`flex items-center gap-2.5 rounded-xl2 px-3 py-2 text-[14px] font-semibold transition-colors ${
          active ? "bg-seal-soft text-seal" : "text-ink hover:bg-surface-2"
        }`}
      >
        <Icon size={18} strokeWidth={active ? 2.4 : 2} aria-hidden />
        {tx(...it.label)}
      </Link>
    );
  };
  return (
    <div className="hidden w-[172px] flex-none md:block lg:w-[196px]">
      <div className="sticky top-[76px] mt-4 max-h-[calc(100dvh-90px)] space-y-3 -mx-1.5 overflow-y-auto px-1.5 pb-3 [scrollbar-width:none]">
        {/* 화면별 추가 내용(홈: 오늘의 목표)이 SideSlot 으로 들어오는 칸 — 메뉴 위 */}
        <div id="side-slot" />
    <nav aria-label={tx("주요 메뉴", "Main menu", "主菜单")} className="space-y-3 rounded-xl3 border border-hairline bg-surface/95 p-2 shadow-hsk backdrop-blur">
        <div className="space-y-0.5">{main.map(item)}</div>
        {more.length > 0 && (
          <div className="space-y-0.5 border-t border-hairline pt-2.5">
            <p className="px-3 pb-1 text-[11.5px] font-bold text-muted">{tx("더보기", "More", "更多")}</p>
            {more.map(item)}
          </div>
        )}
    </nav>
      </div>
    </div>
  );
}
