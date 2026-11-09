"use client";

import { Link, usePathname } from "@/i18n/routing";
import {
  Home,
  AlertCircle,
  Layers,
  PencilLine,
  Wrench,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";

// 하단 탭 (스펙 §3) — HSK 대비 사이트 통합(2026-11)으로 단어(플래시카드)·문제(HSK 유형별) 탭 추가.
// 오답 노트는 도구 허브와 문제 화면의 "틀린 문제 복습"으로 옮겼다.
const ITEMS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/learn", label: "학습", icon: Home },
  { href: "/hsk-study", label: "단어", icon: Layers },
  { href: "/hsk-practice", label: "문제", icon: PencilLine },
  { href: "/errors", label: "오류", icon: AlertCircle },
  { href: "/tools", label: "도구", icon: Wrench },
  { href: "/growth", label: "성장", icon: TrendingUp },
];

export default function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="주요 메뉴"
      className="fixed inset-x-0 bottom-0 z-40 mx-auto flex h-[74px] w-full max-w-[420px] items-stretch hsk-glass border-t border-hairline"
    >
      {ITEMS.map((it) => {
        const active = pathname === it.href || pathname.startsWith(`${it.href}/`);
        const Icon = it.icon;
        return (
          <Link
            key={it.href}
            href={it.href}
            aria-current={active ? "page" : undefined}
            className={`flex flex-1 flex-col items-center justify-center gap-1 ${
              active ? "text-seal" : "text-muted"
            }`}
          >
            <Icon size={22} strokeWidth={active ? 2.4 : 2} aria-hidden />
            <span className="text-[10px] font-bold">{it.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
