"use client";

import type { ReactNode } from "react";
import { Link, usePathname } from "@/i18n/routing";
import { routeHidden } from "@/lib/features";

// 숨긴 기능 화면 — 일반 사용자에겐 '준비 중' 안내, 운영자에겐 화면 위에 '숨김 기능' 띠를 붙여 그대로 보여 준다.
export default function FeatureGate({
  hiddenRoutes,
  adminOnlyRoutes,
  isAdmin,
  children,
}: {
  hiddenRoutes: string[];
  adminOnlyRoutes: string[];
  isAdmin: boolean;
  children: ReactNode;
}) {
  const path = usePathname() || "/";
  if (routeHidden(path, hiddenRoutes)) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="text-[40px]" aria-hidden>
          🛠️
        </p>
        <h1 className="mt-2 text-[18px] font-extrabold text-ink">준비 중인 기능이에요</h1>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-bodytx">더 잘 쓸 수 있게 다듬고 있어요. 완성되면 다시 열어 둘게요.</p>
        <Link href="/learn" className="hsk-btn mt-5 inline-block">
          홈으로
        </Link>
      </div>
    );
  }
  const adminView = isAdmin && routeHidden(path, adminOnlyRoutes);
  return (
    <>
      {adminView && (
        <div className="mx-4 mt-3 flex flex-wrap items-center gap-2 rounded-xl2 border border-dashed border-gold bg-gold/10 px-3 py-2 text-[12.5px] text-ink">
          <span>🔒 숨긴 기능 — 운영자에게만 보여요.</span>
          <Link href="/hsk-admin" className="ml-auto font-bold underline">
            공개 설정
          </Link>
        </div>
      )}
      {children}
    </>
  );
}
