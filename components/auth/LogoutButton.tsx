import { LogOut } from "lucide-react";
import { useLocale } from "next-intl";
import { txFor } from "@/lib/ui-i18n";
import { logout } from "@/app/[locale]/(auth)/login/actions";

// 로그아웃 — 서버 액션(login/actions.ts)이 세션과 역할 캐시 쿠키를 지우고 /login 으로 보낸다.
// variant: full(설정 화면 큰 버튼) · compact(교수 헤더 텍스트) · icon(학생 헤더 동그란 아이콘)
export default function LogoutButton({ compact = false, icon = false }: { compact?: boolean; icon?: boolean }) {
  const label = txFor(useLocale())("로그아웃", "Log out", "退出登录");
  if (icon) {
    return (
      <form action={logout}>
        <button
          type="submit"
          aria-label={label}
          title={label}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-hairline bg-surface text-bodytx transition-colors hover:border-seal hover:text-seal"
        >
          <LogOut size={17} aria-hidden />
        </button>
      </form>
    );
  }
  return (
    <form action={logout}>
      <button
        type="submit"
        className={
          compact
            ? "inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-muted hover:bg-ivory hover:text-ink"
            : "inline-flex w-full items-center justify-center gap-2 rounded-xl2 border border-line2 bg-surface px-4 py-3 text-[14px] font-semibold text-bodytx transition-colors hover:border-seal hover:text-seal"
        }
      >
        <LogOut size={compact ? 13 : 16} aria-hidden />
        {label}
      </button>
    </form>
  );
}
