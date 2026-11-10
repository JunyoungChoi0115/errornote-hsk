"use client";

import { PenLine } from "lucide-react";
import { Link } from "@/i18n/routing";
import { kstToday, promptFor } from "@/lib/hsk-practice/daily-writing";
import { useDailyWriting } from "./use-daily-writing";
import { useTx } from "@/lib/ui-i18n";

// '해야 할 과제'·과제 탭에 들어가는 오늘의 작문 한 줄 — 오늘 마감, 쓰면 완료로 바뀐다.
export default function DailyWritingDue() {
  const { today, records } = useDailyWriting();
  const tx = useTx();
  const date = today ?? kstToday();
  const p = promptFor(date);
  const done = today ? records[date]?.done : false;

  return (
    <Link
      href="/daily-writing"
      className="flex items-center gap-3 rounded-xl2 border border-hairline bg-raise px-3 py-2.5 hover:border-seal"
    >
      <span className={`shrink-0 rounded-md px-2 py-1 text-[11.5px] font-bold ${done ? "bg-jade/15 text-jade" : "bg-seal text-white"}`}>
        {done ? tx("완료 ✓", "Done ✓", "完成 ✓") : tx("오늘", "Today", "今天")}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1 truncate text-[14px] font-semibold text-ink">
          <PenLine size={14} className="shrink-0 text-seal" aria-hidden /> {tx("오늘의 작문", "Daily writing", "今日写作")} · {p.topic}
        </span>
        <span className="block truncate text-[12px] text-muted">
          {tx("스스로 하는 연습 · 문형", "Self practice · pattern", "自主练习 · 句型")} <span lang="zh">{p.pattern.zh}</span> · {tx("2~3문장", "2–3 sentences", "2~3 句")}
        </span>
      </span>
      <span className="text-[12.5px] font-semibold text-seal">{done ? tx("보기 →", "View →", "查看 →") : tx("하기 →", "Start →", "去完成 →")}</span>
    </Link>
  );
}
