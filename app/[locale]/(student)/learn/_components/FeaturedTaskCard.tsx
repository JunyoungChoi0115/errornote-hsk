import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/routing";
import { featuredGroups, featuredLabel, practiceGroups } from "@/lib/hsk-practice/constants";
import SubmitStatus from "@/components/hsk-practice/SubmitStatus";

// 홈 맨 앞 — 수업 과제로 추가된 문제 묶음(문제 탭 맨 위와 같은 것)을 기한(그 주 일요일)까지 크게 보여 준다.
// 과제가 아닌 자율 연습 묶음(practice)도 같은 자리에 초록색으로 따로 띄운다(제출 현황 없음).
// '바로 풀기'는 문제 탭을 열면서 그 유형 10문제를 곧바로 시작한다(?start=유형).
export default function FeaturedTaskCard() {
  const tasks = featuredGroups();
  const practice = practiceGroups(); // 과제가 아닌 자율 연습 묶음(제출 없음)
  const groups = [...tasks, ...practice];
  if (!groups.length) return null;
  return (
    <div className="space-y-3">
      {groups.map((g) => (
        <section
          key={g.label}
          aria-label={`${g.practice ? "자율 연습" : "수업 과제"} · ${g.label}`}
          className={`relative overflow-hidden rounded-xl3 border-2 bg-surface p-4 shadow-hsk ${g.practice ? "border-jade/50" : "border-seal/50"}`}
        >
          <div aria-hidden className={`pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full ${g.practice ? "bg-jade-soft/70" : "bg-seal-soft/70"}`} />
          <div className="relative flex flex-wrap items-center gap-1.5">
            {g.practice ? (
              <>
                <span className="rounded-full bg-jade px-2.5 py-0.5 text-[11.5px] font-bold text-white">✏️ 자율 연습 · 과제 아님</span>
                <span className="rounded-full bg-gold px-2 py-0.5 text-[11px] font-bold text-ink">{featuredLabel(g)}</span>
              </>
            ) : (
              <>
                <span className="rounded-full bg-seal px-2.5 py-0.5 text-[11.5px] font-bold text-white">📌 {g.tag ?? "수업 과제"}</span>
                <span className="rounded-full bg-gold px-2 py-0.5 text-[11px] font-bold text-ink">NEW · {featuredLabel(g)}</span>
                <SubmitStatus modes={g.modes.map((m) => m.mode)} since={g.addedAt} />
              </>
            )}
          </div>
          <h2 className="relative mt-2 text-[17px] font-extrabold leading-snug text-ink">{g.label}</h2>
          {g.desc && <p className="relative mt-1 text-[12.5px] leading-relaxed text-bodytx">{g.desc}</p>}
          <div className="relative mt-3 space-y-2">
            {g.modes.map((m) => (
              <Link
                key={m.mode}
                href={`/hsk-practice?start=${m.mode}`}
                className={`card-pop flex items-center gap-3 rounded-xl2 px-3.5 py-3 text-white shadow-sm hover:opacity-95 ${g.practice ? "bg-jade" : "bg-seal"}`}
              >
                <span lang="zh" className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-white/20 font-cn text-xl font-bold">
                  {m.k}
                </span>
                <span className="min-w-0 flex-1">
                  <span lang="zh" className="block font-cn-sans text-[14.5px] font-bold">
                    {m.zh}
                  </span>
                  <span className="block text-[12px] text-white/85">{m.ko}</span>
                </span>
                <span className="inline-flex flex-none items-center gap-1 text-[13px] font-bold">
                  바로 풀기 <ArrowRight size={15} aria-hidden />
                </span>
              </Link>
            ))}
          </div>
          <Link href="/hsk-practice" className="relative mt-2 inline-block text-[12px] font-semibold text-bodytx hover:text-ink">
            문제 탭에서 문제 수 고르기 →
          </Link>
        </section>
      ))}
    </div>
  );
}
