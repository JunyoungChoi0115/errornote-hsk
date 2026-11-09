"use client";

import { useState } from "react";
import HskAssignClient, { type ProfClass } from "./HskAssignClient";
import HskReportsPanel from "./HskReportsPanel";
import HskAnalysisPanel from "./HskAnalysisPanel";
import { Seg } from "./ui";

// 교수 HSK 화면 — 문제 배포 / 학생이 보낸 풀이 / 유형별 분석
type Tab = "assign" | "reports" | "analysis";

export default function HskProfessorHub({ classes, initialClassId }: { classes: ProfClass[]; initialClassId?: string }) {
  const [tab, setTab] = useState<Tab>("assign");
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="hsk-no-print">
        <Seg
          label="HSK 메뉴"
          options={[
            { value: "assign", label: "문제 배포" },
            { value: "reports", label: "받은 풀이" },
            { value: "analysis", label: "유형별 분석" },
          ]}
          value={tab}
          onChange={setTab}
        />
      </div>
      {tab === "assign" && <HskAssignClient classes={classes} initialClassId={initialClassId} />}
      {tab === "reports" && <HskReportsPanel classes={classes} />}
      {tab === "analysis" && <HskAnalysisPanel classes={classes} />}
    </div>
  );
}
