"use client";

import { useCallback, useEffect, useState } from "react";
import { useHskData } from "@/lib/hsk-practice/data";
import { resolveItems } from "@/lib/hsk-practice/assignment";
import type { ProfClass } from "./HskAssignClient";
import ResultSheet from "./ResultSheet";
import { LoadState, Notice } from "./ui";

// 교수: 학생들이 '문제' 탭에서 풀고 보낸 풀이 — 목록 → 결과지(고른 답·정답 표시, PDF 저장).

interface Row {
  id: string;
  class_id: string;
  title: string;
  score: number;
  total: number;
  created_at: string;
  profiles: { name: string | null; student_id: string | null } | null;
  classes: { name: string } | null;
}
interface Detail extends Row {
  answers: { id: string; chosen: string | null; correct: boolean }[];
}

const fmt = (iso: string) => new Date(iso).toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });

export default function HskReportsPanel({ classes }: { classes: ProfClass[] }) {
  const { data, error } = useHskData("questions");
  const [classId, setClassId] = useState("");
  const [list, setList] = useState<Row[] | null>(null);
  const [open, setOpen] = useState<Detail | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    setList(null);
    const r = await fetch(`/api/hsk-practice/reports${classId ? `?classId=${classId}` : ""}`, { cache: "no-store" });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      setErr(j.error || "불러오지 못했어요.");
      setList([]);
      return;
    }
    setList(j.items ?? []);
  }, [classId]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!data) return <LoadState error={error} />;

  if (open) {
    const items = resolveItems(
      data.questions,
      open.answers.map((a) => a.id),
    );
    const chosen = new Map(open.answers.map((a) => [a.id, a.chosen] as const));
    return (
      <ResultSheet
        title={open.title}
        meta={[
          `학생: ${open.profiles?.name ?? "(이름 없음)"}${open.profiles?.student_id ? ` (${open.profiles.student_id})` : ""}`,
          `반: ${open.classes?.name ?? ""}`,
          `받은 날: ${fmt(open.created_at)}`,
        ]}
        rows={items.map((item) => ({ item, chosen: chosen.get(item.id) ?? null }))}
        onBack={() => setOpen(null)}
        backLabel="← 받은 풀이 목록"
      />
    );
  }

  const view = async (row: Row) => {
    const r = await fetch(`/api/hsk-practice/reports/${row.id}`, { cache: "no-store" });
    const j = await r.json().catch(() => null);
    if (r.ok && j?.report) setOpen(j.report as Detail);
    else setErr(j?.error || "불러오지 못했어요.");
  };

  const remove = async (row: Row) => {
    if (!window.confirm(`${row.profiles?.name ?? "학생"}의 "${row.title}" 풀이를 삭제할까요?`)) return;
    const r = await fetch(`/api/hsk-practice/reports/${row.id}`, { method: "DELETE" });
    if (r.ok) void load();
    else setErr("삭제하지 못했어요.");
  };

  return (
    <div className="space-y-3">
      <p className="text-[13px] text-bodytx">
        학생이 &lsquo;문제&rsquo; 탭에서 직접 풀고 보낸 풀이예요. 열면 학생이 고른 답과 정답이 문항마다 표시되고, PDF로 저장할 수 있어요.
      </p>
      {err && <Notice>{err}</Notice>}
      <select
        aria-label="반 고르기"
        value={classId}
        onChange={(e) => setClassId(e.target.value)}
        className="w-full rounded-lg border border-line2 bg-surface px-3 py-2 text-[14px] text-ink sm:w-auto"
      >
        <option value="">모든 반</option>
        {classes.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name} ({c.semester})
          </option>
        ))}
      </select>

      {!list ? (
        <LoadState />
      ) : !list.length ? (
        <p className="rounded-xl2 border border-dashed border-hairline bg-surface p-6 text-center text-[13px] text-muted">아직 받은 풀이가 없어요.</p>
      ) : (
        <ul className="space-y-2">
          {list.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl2 border border-hairline bg-surface p-3">
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-semibold text-ink">
                  {r.profiles?.name ?? "(이름 없음)"} <span className="font-normal text-muted">· {r.title}</span>
                </p>
                <p className="text-[12px] text-muted">
                  {r.classes?.name} · {fmt(r.created_at)}
                </p>
              </div>
              <b className={`tabular-nums ${r.score / Math.max(1, r.total) < 0.6 ? "text-seal" : "text-jade"}`}>
                {r.score}/{r.total}
              </b>
              <button type="button" onClick={() => void view(r)} className="hsk-chip">
                결과지
              </button>
              <button type="button" onClick={() => void remove(r)} className="hsk-chip !text-seal">
                삭제
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
