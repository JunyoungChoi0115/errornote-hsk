"use client";

import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { Link } from "@/i18n/routing";
import { Card, GoalRing, StatChip } from "@/components/student-ui";
import { kstToday, loadRecords } from "@/lib/hsk-practice/daily-writing";
import { todayStr } from "@/lib/hsk-practice/progress";
import { localQuizToday } from "@/components/hsk-practice/daily-goal";
import { STREAK_MILESTONES } from "@/lib/hsk-practice/word-cards";
import { useTx } from "@/lib/ui-i18n";

/**
 * 오늘의 목표 — 무료로 할 수 있는 학습 3가지: 오늘의 작문 1편 · HSK 문제 10문항 · 단어 카드 10장.
 * (예전 기준 'AI 교정 5문장'은 무료 모드에서 채울 수 없어 바꿨다.)
 */
const QUIZ_GOAL = 10;
const CARD_GOAL = 10;

type Item = "writing" | "quiz" | "cards" | "bonus";

export default function GoalCard({ streakDays, gems: initialGems, compact = false }: { streakDays: number; gems: number; /** 왼쪽 메뉴 아래 좁은 칸용 세로 배치 */ compact?: boolean }) {
  const [state, setState] = useState<{ writing: boolean; quiz: number; cards: number } | null>(null);
  const [gems, setGems] = useState(initialGems);
  const [claimed, setClaimed] = useState<Item[] | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [streak, setStreak] = useState<{ days: number; granted: number[] } | null>(null);
  const claiming = useRef(false);
  const tx = useTx();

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

  // 오늘 받은 보상 목록
  useEffect(() => {
    fetch("/api/daily-goal", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { claimed: [] }))
      .then((j) => {
        setClaimed((j.claimed ?? []) as Item[]);
        if (typeof j.streak === "number") setStreak({ days: j.streak, granted: j.granted ?? [] });
      })
      .catch(() => setClaimed([]));
  }, []);

  // 채운 항목은 자동으로 보석 받기 (항목당 10, 셋 다 채우면 보너스 10)
  useEffect(() => {
    if (!state || !claimed || claiming.current) return;
    const done: Item[] = [];
    if (state.writing) done.push("writing");
    if (state.quiz >= QUIZ_GOAL) done.push("quiz");
    if (state.cards >= CARD_GOAL) done.push("cards");
    const todo: Item[] = done.filter((i) => !claimed.includes(i));
    if (done.length === 3 && !claimed.includes("bonus")) todo.push("bonus");
    if (!todo.length) return;
    claiming.current = true;
    void (async () => {
      let got = 0;
      let list = claimed;
      const extra: string[] = [];
      for (const item of todo) {
        try {
          const r = await fetch("/api/daily-goal", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ item }),
          });
          if (!r.ok) continue;
          const j = await r.json();
          if (j.awarded) got += j.awarded;
          if (typeof j.balance === "number") setGems(j.balance);
          if (Array.isArray(j.claimed)) list = j.claimed as Item[];
          if (typeof j.streak === "number") setStreak((s) => ({ days: j.streak, granted: [...(s?.granted ?? []), ...(j.rewards ?? []).map((r: { days: number }) => r.days)] }));
          for (const rw of (j.rewards ?? []) as { days: number; label: string; icon: string; coins: number }[]) {
            extra.push(rw.coins ? tx(`${rw.days}일 연속 달성! (${rw.label}은 이미 있어서 💎 +${rw.coins})`, `${rw.days}-day streak! (already own ${rw.label}, so 💎 +${rw.coins})`, `连续达成 ${rw.days} 天！（已拥有${rw.label}，改为 💎 +${rw.coins}）`) : tx(`${rw.days}일 연속 달성! ${rw.icon} ${rw.label} 획득`, `${rw.days}-day streak! Got ${rw.icon} ${rw.label}`, `连续达成 ${rw.days} 天！获得 ${rw.icon} ${rw.label}`));
          }
        } catch {
          /* 다음에 다시 시도 */
        }
      }
      setClaimed(list);
      if (got || extra.length) {
        setToast([got ? tx(`+${got} 💎 보석을 받았어요!`, `+${got} 💎 gems earned!`, `获得 +${got} 💎 宝石！`) : "", ...extra].filter(Boolean).join(" "));
        setTimeout(() => setToast(null), extra.length ? 8000 : 4000);
      }
      claiming.current = false;
    })();
  }, [state, claimed]);

  const items = [
    { key: "writing" as Item, label: tx("오늘의 작문 1편", "1 daily writing", "今日写作 1 篇"), sub: state?.writing ? tx("완료", "Done", "完成") : tx("주제 보고 2~3문장", "2–3 sentences on the topic", "看主题写 2~3 句"), done: !!state?.writing, href: "/daily-writing" },
    { key: "quiz" as Item, label: tx(`HSK 문제 ${QUIZ_GOAL}문항`, `${QUIZ_GOAL} HSK questions`, `HSK 题 ${QUIZ_GOAL} 道`), sub: `${Math.min(state?.quiz ?? 0, QUIZ_GOAL)}/${QUIZ_GOAL}`, done: (state?.quiz ?? 0) >= QUIZ_GOAL, href: "/hsk-practice" },
    { key: "cards" as Item, label: tx(`단어 카드 ${CARD_GOAL}장`, `${CARD_GOAL} word cards`, `单词卡 ${CARD_GOAL} 张`), sub: `${Math.min(state?.cards ?? 0, CARD_GOAL)}/${CARD_GOAL}`, done: (state?.cards ?? 0) >= CARD_GOAL, href: "/hsk-study" },
  ];
  const current = items.filter((i) => i.done).length;
  const remaining = items.length - current;

  return (
    <Card className={compact ? "p-3" : "p-4"}>
      <div className={compact ? "flex items-center gap-2.5" : "flex items-center gap-4"}>
        <GoalRing current={current} total={items.length} size={compact ? 52 : 96} />
        <div className="min-w-0 flex-1">
          <h2 className={`font-extrabold text-ink ${compact ? "text-[14px]" : "text-base"}`}>{tx("오늘의 목표", "Today's goal", "今日目标")}</h2>
          <p className={`mt-0.5 text-bodytx ${compact ? "text-[12.5px]" : "text-sm"}`}>
            {!state
              ? tx("불러오는 중…", "Loading…", "加载中…")
              : remaining > 0 && compact
                ? tx(`${remaining}가지 남았어요`, `${remaining} left`, `还剩 ${remaining} 项`)
                : remaining > 0
                ? tx(`${remaining}가지만 더 하면 목표 달성! (다 채우면 보너스 💎 +10)`, `${remaining} more to hit today's goal! (bonus 💎 +10 for all)`, `再完成 ${remaining} 项就达成目标！（全部完成奖励 💎 +10）`)
                : tx("오늘 목표를 모두 달성했어요 🎉", "All of today's goals done 🎉", "今日目标全部达成 🎉")}
          </p>
          {toast && (
            <p role="status" className="mt-1 text-[13px] font-bold text-jade">
              {toast}
            </p>
          )}
          <div className={`mt-3 flex flex-wrap items-center gap-2 ${compact ? "hidden" : ""}`}>
            <StatChip type="flame" value={tx(`${streakDays}일`, `${streakDays}d`, `${streakDays}天`)} />
            <Link href="/cards" aria-label={tx(`보석 ${gems}개 — 단어 카드 뽑기`, `${gems} gems — draw word cards`, `宝石 ${gems} 个 — 抽单词卡`)}>
              <StatChip type="gem" value={gems} />
            </Link>
            <Link href="/cards" className="text-[12px] font-semibold text-seal underline-offset-2 hover:underline">
              🃏 {tx("단어 카드 뽑기", "Draw word cards", "抽单词卡")}
            </Link>
            <Link href="/gacha" className="text-[12px] font-semibold text-bodytx underline-offset-2 hover:underline">
              🎁 {tx("꾸미기 뽑기", "Cosmetic draw", "装饰抽取")}
            </Link>
          </div>
        </div>
      </div>
      {streak && !compact && (
        <p className={`mt-3 rounded-lg bg-surface-2 px-3 py-2 text-bodytx ${compact ? "text-[11.5px]" : "text-[12.5px]"}`}>
          🏆 {tx("목표 연속 달성", "Goal streak", "目标连续达成")} <b className="text-ink">{tx(`${streak.days}일`, `${streak.days} days`, `${streak.days} 天`)}</b>
          {(() => {
            const next = STREAK_MILESTONES.find((m) => !streak.granted.includes(m.days));
            return next ? (
              <>
                {" "}
                · {tx(`다음 보상: ${next.days}일 연속`, `Next reward: ${next.days}-day streak`, `下一个奖励：连续 ${next.days} 天`)} {next.icon} {next.label}
                {next.days > streak.days ? tx(` (${next.days - streak.days}일 남음)`, ` (${next.days - streak.days} days left)`, `（还差 ${next.days - streak.days} 天）`) : ""}
              </>
            ) : (
              tx(" · 모든 연속 보상을 받았어요!", " · All streak rewards collected!", " · 已领取全部连续奖励！")
            );
          })()}
        </p>
      )}
      <ul className={`grid ${compact ? "mt-2 gap-1" : "mt-3 gap-1.5 sm:grid-cols-3"}`}>
        {items.map((it) => (
          <li key={it.label}>
            <Link
              href={it.href}
              className={`flex items-center gap-2 rounded-lg border px-2.5 text-[13px] ${compact ? "py-1" : "py-2"} ${it.done ? "border-jade/40 bg-jade/10" : "border-hairline bg-raise hover:border-seal"}`}
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${it.done ? "bg-jade text-white" : "border border-line2"}`}
                aria-hidden
              >
                {it.done && <Check size={13} />}
              </span>
              <span className="min-w-0">
                <span className={`block truncate font-semibold text-ink ${compact ? "text-[12.5px]" : ""}`}>{it.label}</span>
                <span className={`block text-[11.5px] text-muted ${compact ? "hidden" : ""}`}>
                  {it.sub}
                  {it.done ? (claimed?.includes(it.key) ? tx(" · 💎 받음", " · 💎 claimed", " · 💎 已领取") : "") : " · 💎 +10"}
                </span>
              </span>
              {compact && it.key !== "writing" && !it.done && <span className="ml-auto shrink-0 text-[11px] tabular-nums text-muted">{it.sub}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
