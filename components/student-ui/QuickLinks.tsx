import type { LucideIcon } from "lucide-react";
import { Link } from "@/i18n/routing";

type Tone = "blue" | "jade" | "terra" | "gold";
const TONE: Record<Tone, string> = {
  blue: "bg-blue-soft text-blue",
  jade: "bg-jade-soft text-jade-dark",
  terra: "bg-terra-soft text-terra-dark",
  gold: "bg-gold-soft text-gold-dark",
};

export interface QuickLink {
  href: string;
  icon: LucideIcon;
  title: string;
  /** 마우스를 올리면 보이는 짧은 설명 */
  desc?: string;
  badge?: string;
  tone?: Tone;
}
export interface QuickGroup {
  title: string;
  links: QuickLink[];
}

/**
 * 홈 바로가기 — 예전엔 기능마다 큰 카드(16장)였던 것을 성격별 묶음 안의 작은 타일로 합쳤다.
 * 휴대폰은 묶음마다 3~4칸, PC·태블릿은 홈 맨 아래 전체 폭에 세 묶음을 나란히.
 */
export default function QuickLinks({ title, groups, dock = false }: { title?: string; groups: QuickGroup[]; /** PC·태블릿에서 화면 아래에 붙어 스크롤해도 계속 보이는 바 */ dock?: boolean }) {
  const shown = groups.filter((g) => g.links.length);
  if (!shown.length) return null;
  return (
    <section
      className={`rounded-xl3 border border-hairline bg-surface p-4 ${dock ? "md:sticky md:bottom-3 md:z-20 md:bg-surface/95 md:px-4 md:py-2 md:shadow-hsk md:backdrop-blur" : ""}`}
    >
      {title && <h2 className={`mb-3 text-sm font-bold text-ink ${dock ? "md:sr-only" : ""}`}>{title}</h2>}
      <div className="space-y-3.5 lg:grid lg:grid-cols-[3fr_6fr_4fr] lg:gap-5 lg:space-y-0">
        {shown.map((g) => (
          <div key={g.title}>
            <p className={`mb-1.5 text-[11.5px] font-bold text-muted ${dock ? "md:mb-0.5 md:text-[10.5px]" : ""}`}>{g.title}</p>
            <div className={`grid gap-1.5 ${g.links.length % 4 === 0 ? "grid-cols-4" : "grid-cols-3"} md:grid-cols-[repeat(auto-fill,minmax(76px,1fr))] lg:grid-flow-col lg:grid-cols-none lg:auto-cols-fr`}>
              {g.links.map((l) => {
                const Icon = l.icon;
                return (
                  <Link
                    key={l.href}
                    href={l.href}
                    title={l.desc}
                    className={`relative flex flex-col items-center gap-1 rounded-xl2 px-1 py-2.5 text-center hover:bg-surface-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue/60 ${dock ? "md:py-1" : ""}`}
                  >
                    <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${TONE[l.tone ?? "blue"]} ${dock ? "md:h-8 md:w-8" : ""}`}>
                      <Icon size={18} aria-hidden />
                    </span>
                    <span className="text-[12px] font-semibold leading-tight text-ink">{l.title}</span>
                    {l.badge && (
                      <span className="absolute right-1 top-1 rounded-full bg-seal px-1.5 text-[10px] font-bold leading-[16px] text-white">{l.badge}</span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
