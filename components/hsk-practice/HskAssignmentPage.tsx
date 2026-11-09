"use client";

import { useEffect, useState } from "react";
import { useRouter } from "@/i18n/routing";
import { useHskData } from "@/lib/hsk-practice/data";
import ClassAssignments, { type ClassActive } from "./ClassAssignments";
import { LoadState } from "./ui";

// 과제 탭에서 여는 HSK 배포 세트 — 문제은행(기존 HSK 사이트 문항)을 불러와 풀이/PDF 화면을 띄운다.
export default function HskAssignmentPage({ id, view }: { id: string; view: "solve" | "pdf" }) {
  const router = useRouter();
  const { data, error } = useHskData("questions");
  const [active, setActive] = useState<ClassActive | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void (async () => {
      const r = await fetch(`/api/hsk-practice/assignments/${id}`, { cache: "no-store" });
      const j = await r.json().catch(() => null);
      if (!alive) return;
      if (!r.ok || !j?.assignment) {
        setErr(j?.error || "과제를 불러오지 못했어요.");
        return;
      }
      const sub = j.submission ? { score: j.submission.score, total: j.submission.total, submitted_at: j.submission.submitted_at } : null;
      setActive({ set: { ...j.assignment, submission: sub }, view });
    })();
    return () => {
      alive = false;
    };
  }, [id, view]);

  if (err || error) return <LoadState error={err || error} />;
  if (!data || !active) return <LoadState />;
  return (
    <ClassAssignments
      bank={data.questions}
      active={active}
      backLabel="← 과제 목록으로"
      onActive={(a) => {
        if (a) setActive(a);
        else router.push("/assignments");
      }}
    />
  );
}
