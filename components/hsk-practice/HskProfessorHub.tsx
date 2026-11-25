"use client";

import { useEffect, useState } from "react";
import HskAssignClient, { type ProfClass } from "./HskAssignClient";
import HskReportsPanel from "./HskReportsPanel";
import HskAnalysisPanel from "./HskAnalysisPanel";
import HskSubmitTable from "./HskSubmitTable";
import { Seg } from "./ui";

// 교수 HSK 화면 — 문제 배포 / 학생이 보낸 풀이 / 유형별 분석
type Tab = "assign" | "status" | "reports" | "analysis";

export default function HskProfessorHub({
  classes,
  initialClassId,
  initialTab,
  initialReportId,
}: {
  classes: ProfClass[];
  initialClassId?: string;
  initialTab?: string;
  initialReportId?: string;
}) {
  // 알림·대시보드에서 ?tab=reports&report=ID 로 들어오면 그 결과지를 바로 연다
  const [tab, setTab] = useState<Tab>(initialReportId || initialTab === "reports" ? "reports" : initialTab === "analysis" ? "analysis" : initialTab === "status" ? "status" : "assign");
  const [newCount, setNewCount] = useState(0);
  useEffect(() => {
    fetch("/api/hsk-practice/reports", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { items?: { viewed_at: string | null }[] } | null) => setNewCount((j?.items ?? []).filter((x) => !x.viewed_at).length))
      .catch(() => undefined);
  }, []);
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="hsk-no-print">
        <Seg
          label="HSK 메뉴"
          options={[
            { value: "assign", label: "문제 배포" },
            { value: "status", label: "제출 현황" },
            { value: "reports", label: newCount ? `받은 풀이 (새 ${newCount})` : "받은 풀이" },
            { value: "analysis", label: "유형별 분석" },
          ]}
          value={tab}
          onChange={setTab}
        />
      </div>
      {tab === "assign" && <HskAssignClient classes={classes} initialClassId={initialClassId} />}
      {tab === "status" && <HskSubmitTable />}
      {tab === "reports" && <HskReportsPanel classes={classes} initialReportId={initialReportId} onNewCount={setNewCount} />}
      {tab === "analysis" && <HskAnalysisPanel classes={classes} />}
    </div>
  );
}
