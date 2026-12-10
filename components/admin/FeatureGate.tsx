"use client";

import { createContext, useContext, type ReactNode } from "react";
import { Link, usePathname } from "@/i18n/routing";
import { routeHidden } from "@/lib/features";
import { setShow30 } from "@/lib/hsk-practice/v30";

// 화면 안쪽에서 "이 기능이 지금 이 사람에게 보이는가"를 물을 때 쓰는 숨김 경로 목록(없으면 null)
const HiddenRoutesCtx = createContext<string[] | null>(null);

/** route 기능이 지금 보이는지 — FeatureGate 밖이면 숨김으로 본다 */
export function useRouteVisible(route: string): boolean {
  const hidden = useContext(HiddenRoutesCtx);
  return hidden !== null && !routeHidden(route, hidden);
}

// 숨긴 기능 화면 — 일반 사용자에겐 '준비 중' 안내, 운영자에겐 화면 위에 '숨김 기능' 띠를 붙여 그대로 보여 준다.
export default function FeatureGate({
  hiddenRoutes,
  adminOnlyRoutes,
  isAdmin,
  canUnlock = false,
  homeHref = "/learn",
  children,
}: {
  hiddenRoutes: string[];
  adminOnlyRoutes: string[];
  isAdmin: boolean;
  /** 운영자인데 아직 코드를 안 넣은 경우 — 코드 입력 화면으로 안내 */
  canUnlock?: boolean;
  homeHref?: string;
  children: ReactNode;
}) {
  const path = usePathname() || "/";
  // HSK 3.0 시범 문항은 '/hsk30' 기능이 이 사람에게 보일 때만 문제 목록에 섞는다(자식보다 먼저 정해 둔다)
  setShow30(!routeHidden("/hsk30", hiddenRoutes));
  if (routeHidden(path, hiddenRoutes)) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="text-[40px]" aria-hidden>
          🛠️
        </p>
        <h1 className="mt-2 text-[18px] font-extrabold text-ink">준비 중인 기능이에요</h1>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-bodytx">더 잘 쓸 수 있게 다듬고 있어요. 완성되면 다시 열어 둘게요.</p>
        <Link href={homeHref} className="hsk-btn mt-5 inline-block">
          홈으로
        </Link>
        {canUnlock && (
          <p className="mt-4 text-[12px] text-muted">
            운영자이신가요?{" "}
            <Link href="/hsk-admin" className="font-bold underline">
              운영자 보기 코드 넣기
            </Link>
          </p>
        )}
      </div>
    );
  }
  const adminView = isAdmin && routeHidden(path, adminOnlyRoutes);
  return (
    <HiddenRoutesCtx.Provider value={hiddenRoutes}>
      {adminView && (
        <div className="mx-4 mt-3 flex flex-wrap items-center gap-2 rounded-xl2 border border-dashed border-gold bg-gold/10 px-3 py-2 text-[12.5px] text-ink">
          <span>🔑 운영자 보기 — 학생에게는 숨겨진 기능이에요.</span>
          <Link href="/hsk-admin" className="ml-auto font-bold underline">
            공개 설정
          </Link>
        </div>
      )}
      {children}
    </HiddenRoutesCtx.Provider>
  );
}
