"use client";

import { useCallback, useEffect, useState } from "react";
import { useHskData } from "@/lib/hsk-practice/data";
import { resolveItems } from "@/lib/hsk-practice/assignment";
import type { ProfClass } from "./HskAssignClient";
import ResultSheet, { typeLabel, typeSummary } from "./ResultSheet";
import { LoadState, Notice } from "./ui";

// 교수: 학생들이 '문제' 탭에서 풀고 보낸 풀이 — 목록(새 풀이 NEW) → 분석 + 결과지(고른 답·정답 표시, PDF 저장).
// 알림의 링크(?report=ID)로 들어오면 그 결과지를 바로 연다.

interface Row {
  id: string;
  class_id: string | null;
  title: string;
  score: number;
  total: number;
  created_at: string;
  viewed_at?: string | null;
  student_id?: string;
  profiles: { name: string | null; student_id: string | null } | null;
  classes: { name: string } | null;
}
interface Detail extends Row {
  answers: { id: string; chosen: string | null; correct: boolean }[];
}

const fmt = (iso: string) => new Date(iso).toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });

export default function HskReportsPanel({
  classes,
  initialReportId,
  onNewCount,
}: {
  classes: ProfClass[];
  initialReportId?: string;
  onNewCount?: (n: number) => void;
}) {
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
    onNewCount?.(((j.items ?? []) as Row[]).filter((x) => !x.viewed_at).length);
  }, [classId, onNewCount]);

  useEffect(() => {
    void load();
  }, [load]);

  // 알림에서 바로 들어온 결과지
  const [autoOpened, setAutoOpened] = useState(false);
  useEffect(() => {
    if (!initialReportId || autoOpened) return;
    setAutoOpened(true);
    void (async () => {
      const r = await fetch(`/api/hsk-practice/reports/${initialReportId}`, { cache: "no-store" });
      const j = await r.json().catch(() => null);
      if (r.ok && j?.report) setOpen(j.report as Detail);
      else setErr(j?.error || "결과지를 찾을 수 없어요.");
    })();
  }, [initialReportId, autoOpened]);

  if (!data) return <LoadState error={error} />;

  if (open) {
    const items = resolveItems(
      data.questions,
      open.answers.map((a) => a.id),
    );
    const chosen = new Map(open.answers.map((a) => [a.id, a.chosen] as const));
    const rows = items.map((item) => ({ item, chosen: chosen.get(item.id) ?? null }));
    const sum = typeSummary(rows).sort((a, b) => a.pct - b.pct);
    const weak = sum.filter((s) => s.pct < 70);
    const strong = sum.filter((s) => s.pct >= 85);
    const pct = Math.round((open.score / Math.max(1, open.total)) * 100);
    // 같은 학생이 앞서 보낸 풀이(목록에 있는 것) — 점수 흐름
    const history = (list ?? [])
      .filter((r) => r.student_id && r.student_id === open.student_id && r.id !== open.id)
      .slice(0, 5)
      .reverse();
    return (
      <div className="space-y-3">
      <section className="hsk-no-print rounded-xl2 border border-hairline bg-surface p-4" aria-label="풀이 분석">
        <p className="text-[14px] font-bold text-ink">
          📊 유형 분석 · {open.profiles?.name ?? "학생"} <span className="font-normal text-muted">정답률 {pct}% ({open.score}/{open.total})</span>
        </p>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <div className="rounded-lg bg-seal-soft/50 p-2.5">
            <p className="text-[12px] font-bold text-seal">보충이 필요한 유형</p>
            {weak.length ? (
              <ul className="mt-1 space-y-0.5 text-[12.5px] text-ink">
                {weak.slice(0, 4).map((s) => (
                  <li key={s.mode}>
                    {typeLabel(s.mode)} <b className="tabular-nums">{s.pct}%</b> <span className="text-muted">({s.ok}/{s.n})</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-[12.5px] text-bodytx">70% 아래인 유형이 없어요.</p>
            )}
          </div>
          <div className="rounded-lg bg-jade-soft p-2.5">
            <p className="text-[12px] font-bold text-jade-dark">잘한 유형</p>
            {strong.length ? (
              <ul className="mt-1 space-y-0.5 text-[12.5px] text-ink">
                {strong.slice(-4).reverse().map((s) => (
                  <li key={s.mode}>
                    {typeLabel(s.mode)} <b className="tabular-nums">{s.pct}%</b> <span className="text-muted">({s.ok}/{s.n})</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-[12.5px] text-bodytx">85% 이상인 유형이 아직 없어요.</p>
            )}
          </div>
        </div>
        {history.length > 0 && (
          <p className="mt-2 text-[12px] text-bodytx">
            이 학생의 이전 풀이:{" "}
            {history.map((h) => (
              <span key={h.id} className="mr-2 tabular-nums">
                {Math.round((h.score / Math.max(1, h.total)) * 100)}%
              </span>
            ))}
            → <b className="tabular-nums text-ink">지금 {pct}%</b>
          </p>
        )}
        {weak[0] && <p className="mt-1.5 text-[12px] text-muted">💡 &lsquo;문제 배포&rsquo; 탭에서 {typeLabel(weak[0].mode).split(" · ")[0]} 유형을 과제로 내면 바로 보충할 수 있어요.</p>}
      </section>
      <ResultSheet
        title={open.title}
        meta={[
          `학생: ${open.profiles?.name ?? "(이름 없음)"}${open.profiles?.student_id ? ` (${open.profiles.student_id})` : ""}`,
          `반: ${open.classes?.name ?? "직접 보낸 풀이"}`,
          `받은 날: ${fmt(open.created_at)}`,
        ]}
        rows={rows}
        onBack={() => {
          setOpen(null);
          void load();
        }}
        backLabel="← 받은 풀이 목록"
        canAccept
      />
      </div>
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
        학생이 &lsquo;문제&rsquo; 탭에서 풀고 보낸 결과지예요. 열면 유형 분석과 함께 학생이 고른 답·정답이 문항마다 표시되고, PDF로 저장할 수 있어요. 새 풀이가 오면 알림함에도 떠요.
      </p>
      {err && <Notice>{err}</Notice>}
      <select
        aria-label="반 고르기"
        value={classId}
        onChange={(e) => setClassId(e.target.value)}
        className="w-full rounded-lg border border-line2 bg-surface px-3 py-2 text-[14px] text-ink sm:w-auto"
      >
        <option value="">받은 풀이 전체</option>
        <option value="direct">반 없이 바로 받은 풀이</option>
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
                  {!r.viewed_at && <span className="mr-1.5 rounded-full bg-seal px-1.5 py-0.5 align-middle text-[10px] font-bold text-white">NEW</span>}
                  {r.profiles?.name ?? "(이름 없음)"} <span className="font-normal text-muted">· {r.title}</span>
                </p>
                <p className="text-[12px] text-muted">
                  {r.classes?.name ?? "직접 보낸 풀이"} · {fmt(r.created_at)}
                </p>
              </div>
              <b className={`tabular-nums ${r.score / Math.max(1, r.total) < 0.6 ? "text-seal" : "text-jade"}`}>
                {r.score}/{r.total}
              </b>
              <button type="button" onClick={() => void view(r)} className="hsk-chip">
                결과지·분석 보기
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
