"use client";
import { usePathname } from "@/i18n/routing";

// 학생 셸 폭 — 휴대폰(또는 '📱 모바일로 보기')은 420px 중앙 컬럼,
// PC·태블릿(768px 이상)은 왼쪽 메뉴 + 넓은 본문. 보기 모드는 globals.css 의 md/lg 변형이 처리한다.
export default function StudentShellWidth({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto flex min-h-dvh w-full max-w-[420px] flex-col md:max-w-[1280px]">{children}</div>;
}

// 본문 폭 — 홈·문제·풀이 화면처럼 넓게 짠 화면은 꽉 채우고, 나머지(휴대폰용으로 짠 화면)는 읽기 좋은 폭으로.
const WIDE = ["/learn", "/hsk-practice", "/hsk/session", "/daily-writing"];
export function DeskContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const wide = WIDE.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  return <div className={`mx-auto w-full ${wide ? "" : "md:max-w-[860px]"}`}>{children}</div>;
}
