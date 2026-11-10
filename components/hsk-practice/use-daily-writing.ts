"use client";

import { useEffect, useState } from "react";
import { kstToday, loadRecords, type WritingRecord } from "@/lib/hsk-practice/daily-writing";

/** 오늘 날짜(KST)와 이 기기에 저장된 작문 기록 — 저장되면 다른 카드도 바로 갱신된다. */
export function useDailyWriting() {
  const [today, setToday] = useState<string | null>(null);
  const [records, setRecords] = useState<Record<string, WritingRecord>>({});
  useEffect(() => {
    const sync = () => {
      setToday(kstToday());
      setRecords(loadRecords());
    };
    sync();
    window.addEventListener("daily-writing", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("daily-writing", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return { today, records };
}
