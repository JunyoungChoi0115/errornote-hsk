"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { Link } from "@/i18n/routing";
import { Card, GoalRing, StatChip } from "@/components/student-ui";
import { kstToday, loadRecords } from "@/lib/hsk-practice/daily-writing";
import { todayStr } from "@/lib/hsk-practice/progress";
import { localQuizToday } from "@/components/hsk-practice/daily-goal";

/**
 * 오늘의 목표 — 무료로 할 수 있는 학습 3가지: 오늘의 작문 1편 · HSK 문제 10문항 · 단어 카드 10장.
 * (예전 기준 'AI 교정 5문장'은 무료 모드에서 채울 수 없어 바꿨다.)
 */
const QUIZ_GOAL = 10;
const CARD_GOAL = 10;

export default function GoalCard({ streakDays, gems }: { streakDays: number; gems: number }) {
  const [state, setState] = useState<{ writing: boolean; quiz: number; cards: number } | null>(null);

  useEffect(() => {
    let alive = true;
    const read = async () => {
      const writing = Boolean(loadRecords()[kstToday()]?.done);
      let serverQ = 0;
      let cards = 0;
      try {
        const r = await fetch("/api/hsk-practice/progress", { cache: "no-store" });
        if (r.ok) {
          const j = await r.json();
          const day = j?.data?.daily?.[todayStr()];
          serverQ = Number(day?.q) || 0;
          cards = (Number(day?.n) || 0) + (Number(day?.r) || 0);
        }
      } catch {
        /* 진도를 못 불러와도 나머지는 표시 */
      }
      if (alive) setState({ writing, quiz: serverQ + localQuizToday(), cards });
    };
    void read();
    const onLocal = () => void read();
    window.addEventListener("daily-writing", onLocal);
    window.addEventListener("daily-goal", onLocal);
    return () => {
      alive = false;
      window.removeEventListener("daily-writing", onLocal);
      window.removeEventListener("daily-goal", onLocal);
    };
  }, []);

  const items = [
    { label: "오늘의 작문 1편", sub: state?.writing ? "완료" : "주제 보고 2~3문장", done: !!state?.writing, href: "/daily-writing" },
    { label: `HSK 문제 ${QUIZ_GOAL}문항`, sub: `${Math.min(state?.quiz ?? 0, QUIZ_GOAL)}/${QUIZ_GOAL}`, done: (state?.quiz ?? 0) >= QUIZ_GOAL, href: "/hsk-practice" },
    { label: `단어 카드 ${CARD_GOAL}장`, sub: `${Math.min(state?.cards ?? 0, CARD_GOAL)}/${CARD_GOAL}`, done: (state?.cards ?? 0) >= CARD_GOAL, href: "/hsk-study" },
  ];
  const current = items.filter((i) => i.done).length;
  const remaining = items.length - current;

  return (
    <Card className="p-4">
      <div className="flex items-center gap-4">
        <GoalRing current={current} total={items.length} />
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-extrabold text-ink">오늘의 목표</h2>
          <p className="mt-0.5 text-sm text-bodytx">
            {!state ? "불러오는 중…" : remaining > 0 ? `${remaining}가지만 더 하면 목표 달성!` : "오늘 목표를 모두 달성했어요 🎉"}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <StatChip type="flame" value={`${streakDays}일`} />
            <Link href="/gacha" aria-label={`보석 ${gems}개 — 뽑기에 쓰기`}>
              <StatChip type="gem" value={gems} />
            </Link>
          </div>
        </div>
      </div>
      <ul className="mt-3 grid gap-1.5 sm:grid-cols-3">
        {items.map((it) => (
          <li key={it.label}>
            <Link
              href={it.href}
              className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-[13px] ${it.done ? "border-jade/40 bg-jade/10" : "border-hairline bg-raise hover:border-seal"}`}
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${it.done ? "bg-jade text-white" : "border border-line2"}`}
                aria-hidden
              >
                {it.done && <Check size={13} />}
              </span>
              <span className="min-w-0">
                <span className="block truncate font-semibold text-ink">{it.label}</span>
                <span className="block text-[11.5px] text-muted">{it.sub}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
