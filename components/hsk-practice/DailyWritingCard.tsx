"use client";

import { ArrowRight, Check } from "lucide-react";
import { Link } from "@/i18n/routing";
import { kstToday, promptFor } from "@/lib/hsk-practice/daily-writing";
import { useDailyWriting } from "./use-daily-writing";
import { useTx } from "@/lib/ui-i18n";

// 홈 '오늘의 작문' — 날마다 바뀌는 주제와 꼭 쓸 문형을 보여 주고 작문 화면으로 보낸다.
export default function DailyWritingCard() {
  const { today, records } = useDailyWriting();
  const tx = useTx();
  const date = today ?? kstToday();
  const p = promptFor(date);
  const done = today ? records[date]?.done : false;

  return (
    <div className="hsk-card accent card-pop p-5 text-ink">
      <p className="hsk-eyebrow">今日 · {tx("오늘의 작문", "Daily writing", "今日写作")}</p>
      <h2 className="mt-1 font-serif text-[clamp(22px,5vw,28px)] font-semibold leading-tight">{p.topic}</h2>
      <p className="mt-1.5 text-[13.5px] leading-relaxed text-bodytx">{p.task}</p>
      <div className="mt-3 rounded-lg bg-surface-2 px-3 py-2">
        <p className="text-[11.5px] font-semibold text-muted">{tx("꼭 넣을 문형", "Pattern to use", "必用句型")}</p>
        <p className="mt-0.5">
          <b lang="zh" className="font-cn text-[16px] text-seal">
            {p.pattern.zh}
          </b>
          <span className="ml-2 text-[12.5px] text-bodytx">{p.pattern.ko}</span>
        </p>
      </div>
      <div className="mt-4 flex items-center gap-3">
        <Link
          href="/daily-writing"
          className="inline-flex items-center gap-1.5 rounded-xl2 bg-seal px-5 py-2.5 text-[14.5px] font-bold text-white shadow-hsk hover:opacity-95"
        >
          {done ? tx("다시 보기", "View again", "再次查看") : tx("2~3문장 쓰기", "Write 2–3 sentences", "写 2~3 句")}
          <ArrowRight size={16} aria-hidden />
        </Link>
        {done && (
          <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-jade">
            <Check size={15} aria-hidden /> {tx("오늘 작문 완료", "Done for today", "今日写作已完成")}
          </span>
        )}
      </div>
    </div>
  );
}
