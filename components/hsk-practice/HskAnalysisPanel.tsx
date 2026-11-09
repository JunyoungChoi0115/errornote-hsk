"use client";

import { useEffect, useMemo, useState } from "react";
import { useHskData } from "@/lib/hsk-practice/data";
import { indexBank } from "@/lib/hsk-practice/assignment";
import { QLABEL, QLABEL_KO } from "@/lib/hsk-practice/constants";
import type { ProfClass } from "./HskAssignClient";
import { LoadState, Notice, Seg } from "./ui";

// 교수: 반 하나의 HSK 오답을 유형별로 분류·분석 — 배포 과제 제출 + 학생이 보낸 문제 탭 풀이를 합쳐서.

interface Rec {
  source: "assignment" | "report";
  studentId: string;
  title: string;
  at: string;
  answers: { id: string; chosen: string | null; correct: boolean }[] | null;
}
interface Student {
  id: string;
  name: string;
  number: string | null;
}
type Src = "all" | "assignment" | "report";

const pctColor = (p: number | null) => (p === null ? "text-muted" : p < 60 ? "text-seal" : "text-jade");

export default function HskAnalysisPanel({ classes }: { classes: ProfClass[] }) {
  const { data, error } = useHskData("questions");
  const [classId, setClassId] = useState(classes[0]?.id ?? "");
  const [src, setSrc] = useState<Src>("all");
  const [raw, setRaw] = useState<{ students: Student[]; records: Rec[] } | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!classId) return;
    let alive = true;
    setRaw(null);
    setErr(null);
    void (async () => {
      const r = await fetch(`/api/hsk-practice/analysis?classId=${classId}`, { cache: "no-store" });
      const j = await r.json().catch(() => ({}));
      if (!alive) return;
      if (!r.ok) setErr(j.error || "불러오지 못했어요.");
      else setRaw(j);
    })();
    return () => {
      alive = false;
    };
  }, [classId]);

  const idx = useMemo(() => (data ? indexBank(data.questions) : null), [data]);

  const stats = useMemo(() => {
    if (!raw || !idx) return null;
    const recs = raw.records.filter((r) => src === "all" || r.source === src);
    type Cell = { n: number; ok: number };
    const byMode = new Map<string, Cell & { a: Cell; r: Cell }>();
    const byStudent = new Map<string, Map<string, Cell>>();
    const byQ = new Map<string, { n: number; wrong: number; picks: Map<string, number> }>();
    let n = 0;
    let ok = 0;
    recs.forEach((rec) =>
      (rec.answers ?? []).forEach((a) => {
        const hit = idx.get(a.id);
        if (!hit) return;
        const mode = hit.mode as string;
        const m = byMode.get(mode) ?? { n: 0, ok: 0, a: { n: 0, ok: 0 }, r: { n: 0, ok: 0 } };
        m.n++;
        if (a.correct) m.ok++;
        const part = rec.source === "assignment" ? m.a : m.r;
        part.n++;
        if (a.correct) part.ok++;
        byMode.set(mode, m);

        const sm = byStudent.get(rec.studentId) ?? new Map<string, Cell>();
        const sc = sm.get(mode) ?? { n: 0, ok: 0 };
        sc.n++;
        if (a.correct) sc.ok++;
        sm.set(mode, sc);
        byStudent.set(rec.studentId, sm);

        const q = byQ.get(a.id) ?? { n: 0, wrong: 0, picks: new Map<string, number>() };
        q.n++;
        if (!a.correct) {
          q.wrong++;
          if (a.chosen) q.picks.set(a.chosen, (q.picks.get(a.chosen) ?? 0) + 1);
        }
        byQ.set(a.id, q);
        n++;
        if (a.correct) ok++;
      }),
    );
    const pct = (c: Cell) => (c.n ? Math.round((c.ok / c.n) * 100) : null);
    const modes = [...byMode.entries()]
      .map(([mode, c]) => ({ mode, n: c.n, ok: c.ok, pct: pct(c)!, a: pct(c.a), r: pct(c.r), an: c.a.n, rn: c.r.n }))
      .sort((x, y) => x.pct - y.pct);
    const students = raw.students
      .map((s) => {
        const sm = byStudent.get(s.id);
        const cells = sm ? [...sm.entries()].map(([mode, c]) => ({ mode, n: c.n, pct: pct(c)! })) : [];
        const tot = cells.reduce((t, c) => t + c.n, 0);
        const okc = sm ? [...sm.values()].reduce((t, c) => t + c.ok, 0) : 0;
        return {
          ...s,
          n: tot,
          pct: tot ? Math.round((okc / tot) * 100) : null,
          weak: cells.filter((c) => c.n >= 1 && c.pct < 60).sort((x, y) => x.pct - y.pct).slice(0, 3),
        };
      })
      .sort((x, y) => (x.pct ?? 101) - (y.pct ?? 101));
    const hardest = [...byQ.entries()]
      .filter(([, q]) => q.wrong > 0)
      .map(([id, q]) => {
        const hit = idx.get(id)!;
        const top = [...q.picks.entries()].sort((a, b) => b[1] - a[1])[0];
        return { id, mode: hit.mode as string, q: hit.q, n: q.n, wrong: q.wrong, top };
      })
      .sort((a, b) => b.wrong / b.n - a.wrong / a.n || b.wrong - a.wrong)
      .slice(0, 10);
    return { n, ok, recCount: recs.length, modes, students, hardest };
  }, [raw, idx, src]);

  if (!classes.length) return <Notice>먼저 수업 반을 만들어 주세요.</Notice>;
  if (!data) return <LoadState error={error} />;

  const strip = (h: string) => h.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

  return (
    <div className="space-y-4">
      <p className="text-[13px] text-bodytx">배포한 과제의 제출과 학생이 &lsquo;문제&rsquo; 탭에서 풀어 보낸 풀이를 합쳐, 문항을 유형별로 분류해 정답률을 보여줘요.</p>
      <div className="flex flex-wrap gap-2">
        <select
          aria-label="반 고르기"
          value={classId}
          onChange={(e) => setClassId(e.target.value)}
          className="rounded-lg border border-line2 bg-surface px-3 py-2 text-[14px] text-ink"
        >
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} ({c.semester})
            </option>
          ))}
        </select>
        <div className="min-w-[260px] flex-1">
          <Seg
            label="자료"
            options={[
              { value: "all", label: "전체" },
              { value: "assignment", label: "배포 과제" },
              { value: "report", label: "보낸 풀이" },
            ]}
            value={src}
            onChange={setSrc}
          />
        </div>
      </div>
      {err && <Notice>{err}</Notice>}

      {!stats ? (
        !err && <LoadState />
      ) : !stats.n ? (
        <p className="rounded-xl2 border border-dashed border-hairline bg-surface p-6 text-center text-[13px] text-muted">아직 분석할 풀이가 없어요.</p>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl2 border border-hairline bg-surface p-3">
              <div className="font-serif text-2xl font-semibold text-ink">{stats.recCount}</div>
              <div className="text-[11.5px] font-semibold text-muted">풀이 건수</div>
            </div>
            <div className="rounded-xl2 border border-hairline bg-surface p-3">
              <div className="font-serif text-2xl font-semibold text-ink">{stats.n}</div>
              <div className="text-[11.5px] font-semibold text-muted">푼 문항</div>
            </div>
            <div className="rounded-xl2 border border-hairline bg-surface p-3">
              <div className={`font-serif text-2xl font-semibold ${pctColor(Math.round((stats.ok / stats.n) * 100))}`}>
                {Math.round((stats.ok / stats.n) * 100)}%
              </div>
              <div className="text-[11.5px] font-semibold text-muted">전체 정답률</div>
            </div>
          </div>

          <section className="rounded-xl3 border border-hairline bg-surface p-4">
            <h2 className="text-base text-ink">유형별 정답률 (낮은 순)</h2>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full min-w-[480px] text-left text-[13px]">
                <thead className="text-muted">
                  <tr>
                    <th className="py-1.5 font-semibold">유형</th>
                    <th className="py-1.5 font-semibold">맞힘/푼 수</th>
                    <th className="py-1.5 font-semibold">정답률</th>
                    <th className="py-1.5 font-semibold">배포 과제</th>
                    <th className="py-1.5 font-semibold">보낸 풀이</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.modes.map((m) => (
                    <tr key={m.mode} className="border-t border-hairline">
                      <td className="py-1.5 text-ink">{QLABEL_KO[m.mode] ?? m.mode}</td>
                      <td className="py-1.5 tabular-nums text-bodytx">
                        {m.ok}/{m.n}
                      </td>
                      <td className="py-1.5">
                        <div className="flex items-center gap-2">
                          <span className="h-1.5 w-16 overflow-hidden rounded-full bg-surface-2">
                            <i className="block h-full rounded-full" style={{ width: `${m.pct}%`, background: m.pct < 60 ? "var(--seal)" : "var(--jade)" }} />
                          </span>
                          <b className={`tabular-nums ${pctColor(m.pct)}`}>{m.pct}%</b>
                        </div>
                      </td>
                      <td className={`py-1.5 tabular-nums ${pctColor(m.a)}`}>{m.a === null ? "-" : `${m.a}% (${m.an})`}</td>
                      <td className={`py-1.5 tabular-nums ${pctColor(m.r)}`}>{m.r === null ? "-" : `${m.r}% (${m.rn})`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="rounded-xl3 border border-hairline bg-surface p-4">
            <h2 className="text-base text-ink">학생별 약한 유형</h2>
            <p className="mt-0.5 text-[12px] text-muted">정답률 60% 미만인 유형을 낮은 순으로 최대 3개 보여줘요.</p>
            <ul className="mt-2 space-y-1.5">
              {stats.students.map((s) => (
                <li key={s.id} className="flex flex-wrap items-baseline gap-x-2 border-t border-hairline pt-1.5 text-[13px] first:border-0 first:pt-0">
                  <b className="text-ink">{s.name}</b>
                  {s.number && <span className="text-[12px] text-muted">{s.number}</span>}
                  <span className={`tabular-nums ${pctColor(s.pct)}`}>{s.pct === null ? "풀이 없음" : `${s.pct}% · ${s.n}문항`}</span>
                  <span className="ml-auto flex flex-wrap gap-1">
                    {s.weak.map((w) => (
                      <span key={w.mode} className="rounded-md bg-seal-soft px-1.5 py-0.5 text-[11.5px] font-semibold text-seal">
                        {QLABEL_KO[w.mode] ?? w.mode} {w.pct}%
                      </span>
                    ))}
                    {s.pct !== null && !s.weak.length && <span className="text-[11.5px] text-jade">약한 유형 없음</span>}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-xl3 border border-hairline bg-surface p-4">
            <h2 className="text-base text-ink">많이 틀린 문항</h2>
            <ol className="mt-2 space-y-2">
              {stats.hardest.map((h, i) => (
                <li key={h.id} className="border-t border-hairline pt-2 text-[13px] first:border-0 first:pt-0">
                  <div className="flex items-center gap-2 text-[12px]">
                    <b className="text-ink">{i + 1}.</b>
                    <span className="text-muted">{QLABEL[h.mode] ?? h.mode}</span>
                    <span className="ml-auto font-semibold text-seal">
                      {h.wrong}/{h.n} 오답
                    </span>
                  </div>
                  <p lang="zh" className="mt-0.5 line-clamp-2 font-cn-sans text-bodytx">
                    {strip(h.q.q) || "(지문 문항)"}
                  </p>
                  <p className="text-[12px] text-bodytx">
                    정답 <b className="text-ink" lang="zh">{h.q.o[h.q.a]}</b>
                    {h.top && (
                      <>
                        {" "}· 가장 많이 고른 오답 <b className="text-seal" lang="zh">{h.top[0]}</b> ({h.top[1]}명)
                      </>
                    )}
                  </p>
                </li>
              ))}
            </ol>
          </section>
        </>
      )}
    </div>
  );
}
