"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

// 왼쪽 메뉴(SideNav) 아래 칸(#side-slot)에 내용을 띄운다 — 그 칸이 보일 때(PC·태블릿)만.
// 휴대폰·'모바일로 보기'에서는 칸이 숨어 있으니 원래 자리에 그대로 그린다.
export default function SideSlot({ children }: { children: (inSide: boolean) => React.ReactNode }) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const check = () => {
      const el = document.getElementById("side-slot");
      setSlot(el && el.offsetParent !== null ? el : null);
    };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);
  return slot ? createPortal(children(true), slot) : <>{children(false)}</>;
}
