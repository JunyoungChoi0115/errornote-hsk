import { LogOut } from "lucide-react";
import { logout } from "@/app/[locale]/(auth)/login/actions";

// 로그아웃 — 서버 액션(login/actions.ts)이 세션과 역할 캐시 쿠키를 지우고 /login 으로 보낸다.
export default function LogoutButton({ compact = false }: { compact?: boolean }) {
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
        로그아웃
      </button>
    </form>
  );
}
