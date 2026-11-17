"use client";
import { useEffect, useState } from "react";
import { Monitor, Smartphone } from "lucide-react";

// PC·태블릿 화면 ↔ 📱 모바일로 보기 전환. 넓은 화면(실제 폭 768px 이상)에서만 보인다.
// 선택은 이 브라우저에 기억(localStorage 'en-view')하고, app/layout.tsx 의 첫 페인트 스크립트가 다시 적용한다.
export default function ViewModeToggle() {
  const [mobile, setMobile] = useState(false);
  useEffect(() => setMobile(document.documentElement.dataset.view === "mobile"), []);
  const flip = () => {
    const next = !mobile;
    try {
      localStorage.setItem("en-view", next ? "mobile" : "pc");
    } catch {}
    if (next) document.documentElement.dataset.view = "mobile";
    else delete document.documentElement.dataset.view;
    setMobile(next);
    window.scrollTo(0, 0);
    window.dispatchEvent(new Event("resize"));
  };
  return (
    <button
      type="button"
      onClick={flip}
      title={mobile ? "넓은 PC·태블릿 화면으로 보기" : "휴대폰 화면처럼 좁게 보기"}
      className="hidden h-9 items-center gap-1.5 rounded-full border border-hairline bg-surface px-3 text-[12.5px] font-bold text-bodytx hover:text-ink vw-md:inline-flex"
    >
      {mobile ? <Monitor size={15} aria-hidden /> : <Smartphone size={15} aria-hidden />}
      {mobile ? "PC" : "모바일로 보기"}
    </button>
  );
}
