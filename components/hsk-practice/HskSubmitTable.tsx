"use client";

import { useEffect, useState } from "react";

// 교수: 수업 과제 제출 현황 — 명단의 이름 × 과제. 나에게 보낸 풀이 기준.
type Cell = { at: string; score: number; total: number; count: number; late: boolean } | null;
type Data = { tasks: { label: string; addedAt: string; due: string | null }[]; rows: { name: string; hasAccount: boolean; isProfessor: boolean; cells: Cell[] }[] };

const kst = (iso: string) => {
  const d = new Date(new Date(iso).getTime() + 9 * 3600000);
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()} ${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
};

export default function HskSubmitTable() {
  const [data, setData] = useState<Data | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    fetch("/api/hsk-practice/reports/status", { cache: "no-store" })
      .then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || "불러오지 못했어요.");
        setData(j as Data);
      })
      .catch((e: Error) => setErr(e.message));
  }, []);

  if (err) return <p className="rounded-lg bg-surface-2 p-3 text-[13px] text-seal">{err}</p>;
  if (!data) return <p className="text-[13px] text-muted">제출 현황을 불러오는 중…</p>;
  if (!data.tasks.length) return <p className="text-[13px] text-muted">아직 올린 수업 과제가 없어요.</p>;

  const students = data.rows.filter((r) => r.hasAccount);
  return (
    <section className="rounded-xl3 border border-hairline bg-surface p-4">
      <h2 className="text-base font-bold text-ink">과제 제출 현황</h2>
      <p className="mt-1 text-[12.5px] text-bodytx">
        수업 명단 {data.rows.length}명 기준이에요. 과제를 올린 날 이후 교수님께 보낸 풀이에 그 과제 유형 문제가 들어 있으면 제출로 셉니다.
      </p>
      <div className="mt-3 flex flex-wrap gap-2 text-[12px]">
        {data.tasks.map((t, i) => {
          const done = students.filter((r) => r.cells[i]).length;
          return (
            <span key={t.label} className="rounded-full bg-surface-2 px-2.5 py-1 font-semibold text-ink">
              {t.label}: <b className="text-jade-dark">{done}</b>/{students.length}명 제출
            </span>
          );
        })}
      </div>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[480px] border-collapse text-[13px]">
          <thead>
            <tr className="border-b border-hairline text-left text-[12px] text-muted">
              <th scope="col" className="py-2 pr-3 font-semibold">이름</th>
              {data.tasks.map((t) => (
                <th key={t.label} scope="col" className="px-2 py-2 font-semibold">
                  {t.label}
                  {t.due && <span className="block text-[11px] font-normal">마감 {kst(t.due).split(" ")[0]}</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.rows.map((r) => (
              <tr key={r.name} className="border-b border-hairline last:border-0">
                <th scope="row" className="py-2 pr-3 text-left font-semibold text-ink">{r.name}</th>
                {r.cells.map((c, i) => (
                  <td key={i} className="px-2 py-2">
                    {!r.hasAccount ? (
                      <span className="text-[12px] text-muted">{r.isProfessor ? "교수님" : "가입 전"}</span>
                    ) : c ? (
                      <span className="inline-flex flex-wrap items-center gap-1">
                        <span className="rounded-full bg-jade-soft px-2 py-0.5 text-[12px] font-bold text-jade-dark">✅ 제출</span>
                        <span className="text-[12px] text-bodytx">
                          {kst(c.at)} · {c.score}/{c.total}
                          {c.count > 1 && ` · ${c.count}회`}
                        </span>
                        {c.late && <span className="rounded bg-gold-soft px-1.5 text-[11px] font-bold text-ink">기한 후</span>}
                      </span>
                    ) : (
                      <span className="rounded-full bg-seal-soft px-2 py-0.5 text-[12px] font-bold text-seal">미제출</span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-[11.5px] text-muted">'가입 전'은 사이트에 같은 이름의 학생 계정이 없는 경우예요. 학생이 설정 › 내 이름을 명단과 같게 적으면 바로 맞춰져요.</p>
    </section>
  );
}
