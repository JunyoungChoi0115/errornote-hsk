"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useHskData } from "@/lib/hsk-practice/data";
import { orderedGroups, QLABEL, QLABEL_KO } from "@/lib/hsk-practice/constants";
import { ASSIGNABLE_MODES, poolSize, resolveItems, type AssignLevel } from "@/lib/hsk-practice/assignment";
import { escapeHtml, qhtmlFor } from "@/lib/hsk-practice/quiz";
import type { QuizMode } from "@/lib/hsk-practice/types";
import { Link } from "@/i18n/routing";
import PrintSheet from "./PrintSheet";
import QuestionPicker from "./QuestionPicker";
import ResultSheet from "./ResultSheet";
import { LoadState, Notice, PageHead, Rich, Seg } from "./ui";

// 교수자: 반을 골라 HSK 문제 유형·급수·문항 수를 정해 학생들에게 배포하고, 결과를 본다.

export interface ProfClass {
  id: string;
  name: string;
  semester: string;
}

interface SetRow {
  id: string;
  class_id: string;
  title: string;
  modes: string[];
  level: string;
  question_ids: string[];
  due_date: string | null;
  created_at: string;
  classes: { name: string; semester: string; enrollments: { count: number }[] } | null;
  hsk_assignment_submissions: { count: number }[];
}

interface Results {
  summary: { enrolled: number; submitted: number; average: number | null; total: number };
  students: { studentId: string; name: string; number: string | null; score: number | null; total: number; submittedAt: string | null; answers: { id: string; chosen: string | null }[] | null }[];
  questions: { id: string; correct: number; answered: number; picks: Record<string, number> }[];
}

const LEVELS: { value: AssignLevel; label: string }[] = [
  { value: "all", label: "전체" },
  { value: "4", label: "4급" },
  { value: "5", label: "5급" },
  { value: "6", label: "6급" },
];

const fmt = (iso: string | null) => (iso ? new Date(iso).toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "-");

export default function HskAssignClient({ classes, initialClassId }: { classes: ProfClass[]; initialClassId?: string }) {
  const { data, error } = useHskData("questions");
  const [list, setList] = useState<SetRow[] | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // 만들기 폼
  const today = new Date();
  const [classId, setClassId] = useState(classes.find((c) => c.id === initialClassId)?.id ?? classes[0]?.id ?? "");
  const [title, setTitle] = useState(`HSK 연습 ${today.getMonth() + 1}/${today.getDate()}`);
  const [level, setLevel] = useState<AssignLevel>("all");
  const [modes, setModes] = useState<Set<QuizMode>>(new Set());
  const [count, setCount] = useState("10");
  const [due, setDue] = useState("");
  // 출제 방식: 유형만 고르면 무작위 / 문제은행에서 직접 고르기
  const [how, setHow] = useState<"random" | "pick">("random");
  const [pickedIds, setPickedIds] = useState<string[]>([]);

  // 보기 모드
  const [view, setView] = useState<{ kind: "results" | "pdf"; set: SetRow } | null>(null);
  const [results, setResults] = useState<Results | null>(null);
  // 결과 화면에서 학생 1명의 풀이 결과지
  const [sheetOf, setSheetOf] = useState<Results["students"][number] | null>(null);

  const load = useCallback(async () => {
    const r = await fetch("/api/hsk-practice/assignments", { cache: "no-store" });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      setMsg({ ok: false, text: j.error || "목록을 불러오지 못했어요." });
      setList([]);
      return;
    }
    setList(j.items ?? []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const pool = useMemo(() => (data ? poolSize(data.questions, [...modes], level) : 0), [data, modes, level]);

  if (!data) return <LoadState error={error} />;
  const bank = data.questions;

  if (view?.kind === "pdf") {
    const items = resolveItems(bank, view.set.question_ids);
    return (
      <PrintSheet
        items={items}
        levelLabel={LEVELS.find((l) => l.value === view.set.level)?.label ?? "전체"}
        typeLabels={view.set.modes.map((m) => QLABEL_KO[m] ?? m)}
        onBack={() => setView(null)}
        onReshuffle={() => setView(null)}
        title={view.set.title}
        hideReshuffle
      />
    );
  }

  if (view?.kind === "results" && sheetOf?.answers) {
    const items = resolveItems(bank, view.set.question_ids);
    const chosen = new Map(sheetOf.answers.map((a) => [a.id, a.chosen] as const));
    return (
      <div className="mx-auto max-w-3xl">
        <ResultSheet
          title={view.set.title}
          meta={[
            `학생: ${sheetOf.name}${sheetOf.number ? ` (${sheetOf.number})` : ""}`,
            `반: ${view.set.classes?.name ?? ""}`,
            `제출: ${fmt(sheetOf.submittedAt)}`,
          ]}
          rows={items.map((item) => ({ item, chosen: chosen.get(item.id) ?? null }))}
          onBack={() => setSheetOf(null)}
          backLabel="← 결과로"
          canAccept
        />
      </div>
    );
  }

  if (view?.kind === "results") {
    const items = resolveItems(bank, view.set.question_ids);
    const byId = new Map(items.map((it) => [it.id, it]));
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <button type="button" onClick={() => setView(null)} className="rounded-lg border border-line2 bg-raise px-2.5 py-1 text-[12px] font-semibold text-bodytx hover:text-ink">
          ← 목록으로
        </button>
        <PageHead eyebrow={view.set.classes?.name ?? ""} title={view.set.title} sub={`${view.set.question_ids.length}문항 · 마감 ${fmt(view.set.due_date)}`} />
        {!results ? (
          <LoadState />
        ) : (
          <>
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl2 border border-hairline bg-surface p-3">
                <div className="font-serif text-2xl font-semibold text-ink">
                  {results.summary.submitted}/{results.summary.enrolled}
                </div>
                <div className="text-[11.5px] font-semibold text-muted">제출</div>
              </div>
              <div className="rounded-xl2 border border-hairline bg-surface p-3">
                <div className="font-serif text-2xl font-semibold text-seal">
                  {results.summary.average === null ? "-" : results.summary.average.toFixed(1)}
                </div>
                <div className="text-[11.5px] font-semibold text-muted">평균 / {results.summary.total}</div>
              </div>
              <div className="rounded-xl2 border border-hairline bg-surface p-3">
                <div className="font-serif text-2xl font-semibold text-jade">
                  {results.summary.average === null ? "-" : `${Math.round((results.summary.average / results.summary.total) * 100)}%`}
                </div>
                <div className="text-[11.5px] font-semibold text-muted">평균 정답률</div>
              </div>
            </div>

            <section className="rounded-xl3 border border-hairline bg-surface p-4">
              <h2 className="text-base text-ink">학생별 점수</h2>
              <div className="mt-2 overflow-x-auto">
                <table className="w-full min-w-[420px] text-left text-[13px]">
                  <thead className="text-muted">
                    <tr>
                      <th scope="col" className="py-1.5 font-semibold">이름</th>
                      <th scope="col" className="py-1.5 font-semibold">학번</th>
                      <th scope="col" className="py-1.5 font-semibold">점수</th>
                      <th scope="col" className="py-1.5 font-semibold">제출 시각</th>
                      <th scope="col" className="py-1.5 font-semibold">풀이</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.students.map((s) => (
                      <tr key={s.studentId} className="border-t border-hairline">
                        <td className="py-1.5 text-ink">{s.name}</td>
                        <td className="py-1.5 text-bodytx">{s.number ?? "-"}</td>
                        <td className="py-1.5 tabular-nums">
                          {s.score === null ? <span className="text-muted">미제출</span> : <b className="text-ink">{s.score}/{s.total}</b>}
                        </td>
                        <td className="py-1.5 text-bodytx">{fmt(s.submittedAt)}</td>
                        <td className="py-1.5">
                          {s.answers ? (
                            <button type="button" onClick={() => setSheetOf(s)} className="hsk-chip">
                              결과지
                            </button>
                          ) : (
                            <span className="text-muted">-</span>
                          )}
                        </td>
                      </tr>
                    ))}
                    {!results.students.length && (
                      <tr>
                        <td colSpan={5} className="py-3 text-center text-bodytx">
                          아직 이 반에 등록한 학생이 없어요. 반 초대코드를 학생들에게 알려 주세요.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="rounded-xl3 border border-hairline bg-surface p-4">
              <h2 className="text-base text-ink">문항별 정답률</h2>
              <p className="mt-0.5 text-[12px] text-muted">정답률이 낮은 문항은 수업에서 다시 짚어 보세요.</p>
              <ol className="mt-3 space-y-3">
                {results.questions.map((q, i) => {
                  const it = byId.get(q.id);
                  const pct = results.summary.submitted ? Math.round((q.correct / results.summary.submitted) * 100) : null;
                  const wrongTop = Object.entries(q.picks)
                    .filter(([t]) => it && t !== it.o[it.a])
                    .sort((a, b) => b[1] - a[1])[0];
                  return (
                    <li key={q.id} className="border-t border-hairline pt-3 first:border-0 first:pt-0">
                      <div className="flex items-center gap-2 text-[12px]">
                        <b className="text-ink">{i + 1}.</b>
                        <span className="text-muted">{it ? QLABEL[it.mode] : q.id}</span>
                        <span className={`ml-auto font-semibold ${pct === null ? "text-muted" : pct < 60 ? "text-seal" : "text-jade"}`}>
                          {pct === null ? "-" : `${pct}%`}
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-2">
                        <i className="block h-full rounded-full" style={{ width: `${pct ?? 0}%`, background: (pct ?? 100) < 60 ? "var(--seal)" : "var(--jade)" }} />
                      </div>
                      {it && <Rich html={qhtmlFor(it, escapeHtml)} className="mt-1.5 line-clamp-2 font-cn-sans text-[13px] text-bodytx" />}
                      {it && (
                        <p className="mt-0.5 text-[12px] text-bodytx">
                          정답 <b className="text-ink" lang="zh">{it.o[it.a]}</b>
                          {wrongTop && (
                            <>
                              {" "}· 가장 많이 고른 오답 <b className="text-seal" lang="zh">{wrongTop[0]}</b> ({wrongTop[1]}명)
                            </>
                          )}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ol>
            </section>
          </>
        )}
      </div>
    );
  }

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const r = await fetch("/api/hsk-practice/assignments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          classId,
          title,
          ...(how === "pick" ? { questionIds: pickedIds } : { modes: [...modes] }),
          level,
          count: Number(count),
          dueDate: due ? new Date(due).toISOString() : null,
        }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "배포하지 못했어요.");
      setMsg({ ok: true, text: `${j.count}문항을 배포했어요. 학생들의 '과제' 탭과 '문제' 화면 맨 위에 나타나요.` });
      setModes(new Set());
      setPickedIds([]);
      void load();
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const openResults = async (set: SetRow) => {
    setSheetOf(null);
    setView({ kind: "results", set });
    setResults(null);
    const r = await fetch(`/api/hsk-practice/assignments/${set.id}/results`, { cache: "no-store" });
    const j = await r.json().catch(() => null);
    if (r.ok && j) setResults(j);
    else setMsg({ ok: false, text: j?.error || "결과를 불러오지 못했어요." });
  };

  const remove = async (set: SetRow) => {
    if (!window.confirm(`"${set.title}" 세트를 삭제할까요? 학생 제출 결과도 함께 지워져요.`)) return;
    const r = await fetch(`/api/hsk-practice/assignments/${set.id}`, { method: "DELETE" });
    if (r.ok) void load();
    else setMsg({ ok: false, text: "삭제하지 못했어요." });
  };

  const input = "w-full rounded-lg border border-line2 bg-surface px-3 py-2 text-[14px] text-ink outline-none focus:border-focus";

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHead
        eyebrow="HSK · 문제 배포"
        title="HSK 문제 배포"
        sub="반을 고르고 문제 유형·급수·문항 수를 정하면, 같은 문항 세트가 반 학생 모두에게 나가요. 학생은 '과제' 탭에서 온라인으로 풀거나 PDF로 받아 풀 수 있고, 제출 결과는 여기서 볼 수 있어요."
      />
      {msg && <Notice>{msg.text}</Notice>}

      {classes.length === 0 ? (
        <Notice>
          먼저 <Link href="/classes" className="underline">수업 관리</Link>에서 반을 만들고, 초대코드로 학생들을 등록해 주세요.
        </Notice>
      ) : (
        <form onSubmit={create} className="hsk-card accent space-y-4 p-4 sm:p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="as-class" className="mb-1 block text-[12px] font-semibold text-muted">
                반
              </label>
              <select id="as-class" value={classId} onChange={(e) => setClassId(e.target.value)} className={input}>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.semester})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="as-title" className="mb-1 block text-[12px] font-semibold text-muted">
                제목
              </label>
              <input id="as-title" value={title} maxLength={100} onChange={(e) => setTitle(e.target.value)} className={input} required />
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-[12px] font-semibold text-muted">급수</p>
            <Seg label="급수" options={LEVELS} value={level} onChange={setLevel} />
          </div>

          <div>
            <p className="mb-1.5 text-[12px] font-semibold text-muted">출제 방식</p>
            <Seg
              label="출제 방식"
              options={[
                { value: "random", label: "유형만 고르고 무작위" },
                { value: "pick", label: "문항 직접 고르기" },
              ]}
              value={how}
              onChange={setHow}
            />
          </div>

          {how === "pick" ? (
            <div>
              <p className="mb-1.5 text-[12px] text-muted">학생 '문제' 탭과 같은 문제은행이에요. 유형을 눌러 목록을 보고 낼 문항을 체크하세요. (듣기 제외)</p>
              <QuestionPicker bank={bank} level={level} selected={pickedIds} onChange={setPickedIds} />
            </div>
          ) : (
          <div className="space-y-3">
              <p className="text-[12px] font-semibold text-muted">문제 유형 (여러 개 선택 가능 · 듣기 제외)</p>
              {orderedGroups().map((g) => (
                <div key={g.label}>
                  <p className="mb-1.5 text-[11.5px] font-bold text-muted">{g.label}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {g.modes
                      .filter((m) => ASSIGNABLE_MODES.includes(m.mode))
                      .map((m) => {
                        const on = modes.has(m.mode);
                        const n = poolSize(bank, [m.mode], level);
                        return (
                          <button
                            key={m.mode}
                            type="button"
                            aria-pressed={on}
                            disabled={!n}
                            onClick={() =>
                              setModes((s) => {
                                const next = new Set(s);
                                if (next.has(m.mode)) next.delete(m.mode);
                                else next.add(m.mode);
                                return next;
                              })
                            }
                            className="hsk-chip disabled:opacity-40"
                          >
                            <span lang="zh" className="mr-1 font-cn-sans">
                              {m.k}
                            </span>
                            {QLABEL_KO[m.mode]} <span className="opacity-60">{n}</span>
                          </button>
                        );
                      })}
                  </div>
                </div>
              ))}
            </div>
  
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            {how === "random" ? (
              <div>
                <p className="mb-1.5 text-[12px] font-semibold text-muted">문항 수</p>
                <Seg label="문항 수" options={["10", "20", "30"].map((v) => ({ value: v, label: `${v}문항` }))} value={count} onChange={setCount} />
              </div>
            ) : (
              <div />
            )}
            <div>
              <label htmlFor="as-due" className="mb-1.5 block text-[12px] font-semibold text-muted">
                마감(선택)
              </label>
              <input id="as-due" type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} className={input} />
            </div>
          </div>

          {how === "pick" ? (
            <button type="submit" disabled={busy || !pickedIds.length || !classId} className="hsk-btn w-full">
              {busy ? "배포하는 중…" : pickedIds.length ? `고른 ${pickedIds.length}문항 배포` : "문항을 하나 이상 체크하세요"}
            </button>
          ) : (
            <button type="submit" disabled={busy || !modes.size || !classId || pool < 1} className="hsk-btn w-full">
              {busy ? "배포하는 중…" : modes.size ? `학생들에게 배포 (${Math.min(Number(count), pool)}문항)` : "유형을 하나 이상 고르세요"}
            </button>
          )}
          {how === "random" && modes.size > 0 && pool < Number(count) && (
            <p className="text-[12px] text-muted">고른 조건의 문항이 {pool}개라 {pool}문항으로 배포돼요.</p>
          )}
        </form>
      )}

      <section>
        <h2 className="mb-2 text-base text-ink">배포한 세트</h2>
        {!list ? (
          <LoadState />
        ) : !list.length ? (
          <p className="text-[13px] text-bodytx">아직 배포한 세트가 없어요.</p>
        ) : (
          <ul className="space-y-2">
            {list.map((s) => {
              const enrolled = s.classes?.enrollments?.[0]?.count ?? 0;
              const submitted = s.hsk_assignment_submissions?.[0]?.count ?? 0;
              return (
                <li key={s.id} className="rounded-xl2 border border-hairline bg-surface p-3">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <b className="text-ink">{s.title}</b>
                    <span className="text-[12px] text-muted">
                      {s.classes?.name} · {s.question_ids.length}문항 · 마감 {fmt(s.due_date)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[12px] text-bodytx">
                    {s.modes.map((m) => QLABEL_KO[m] ?? m).join(" · ")} · 제출 {submitted}/{enrolled}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button type="button" onClick={() => void openResults(s)} className="hsk-chip">
                      결과 보기
                    </button>
                    <button type="button" onClick={() => setView({ kind: "pdf", set: s })} className="hsk-chip">
                      PDF 문제지
                    </button>
                    <button type="button" onClick={() => void remove(s)} className="hsk-chip !text-seal">
                      삭제
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
