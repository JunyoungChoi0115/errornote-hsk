"use client";

import { useEffect, useRef, useState } from "react";
import { Settings, User } from "lucide-react";
import { Link } from "@/i18n/routing";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import LogoutButton from "@/components/auth/LogoutButton";
import { useTx } from "@/lib/ui-i18n";

// 상단 바 👤 메뉴 — 설정 · 언어 · 로그아웃을 한곳에(상단 바를 가볍게).
export default function ProfileMenu() {
  const [open, setOpen] = useState(false);
  const tx = useTx();
  const box = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={tx("내 메뉴", "My menu", "我的菜单")}
        className={`flex h-9 w-9 items-center justify-center rounded-full border bg-surface text-bodytx transition-colors ${
          open ? "border-seal text-seal" : "border-hairline hover:text-ink"
        }`}
      >
        <User size={18} aria-hidden />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-11 z-40 w-52 rounded-xl2 border border-hairline bg-surface p-2 shadow-hsk">
          <Link
            href="/settings"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-[13.5px] font-semibold text-ink hover:bg-surface-2"
          >
            <Settings size={15} aria-hidden /> {tx("설정 · 프로필", "Settings · Profile", "设置 · 个人资料")}
          </Link>
          <div className="flex items-center justify-between rounded-lg px-2.5 py-2 text-[13px] text-bodytx">
            {tx("언어", "Language", "语言")}
            <LanguageSwitcher />
          </div>
          <div className="mt-1 border-t border-hairline pt-2">
            <LogoutButton />
          </div>
        </div>
      )}
    </div>
  );
}
