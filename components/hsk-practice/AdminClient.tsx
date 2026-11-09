"use client";

import { useEffect, useState } from "react";
import { PageHead, LoadState, Seg } from "./ui";
import AdminHotwords from "./AdminHotwords";

// 운영자 화면 — 전체 가입자 HSK 학습 현황 시트 + 피드백 모아보기 (hsk_admins 에 등록된 계정만).

interface UserRow {
  id: string;
  email: string;
  name: string;
  role: string;
  created: string;
  wordbook: number;
  lastSync: string;
  st: { introduced: number; mature: number; reps: number; activeDays: number; streak: number; today: number; last: string };
}
interface SelfClass {
  id: string;
  ownerEmail: string;
  ownerName: string;
  ownerRole: string;
  created: string;
  others: string[];
  sessions: number;
  lastSession: string;
}
interface Fb {
  id: string;
  email: string | null;
  rating: number;
  pros: string;
  cons: string;
  suggestions: string;
  created_at: string;
}

const COLS: [string, (r: UserRow) => string | number][] = [
  ["이메일", (r) => r.email],
  ["이름", (r) => r.name],
  ["역할", (r) => (r.role === "professor" ? "교수" : "학생")],
  ["가입일", (r) => r.created],
  ["시작 단어", (r) => r.st.introduced],
  ["장기기억", (r) => r.st.mature],
  ["학습한 날", (r) => r.st.activeDays],
  ["연속일", (r) => r.st.streak],
  ["오늘", (r) => r.st.today],
  ["누적 복습", (r) => r.st.reps],
  ["단어장", (r) => r.wordbook],
  ["최근 동기화", (r) => r.lastSync],
];

export default function AdminClient() {
  const [tab, setTab] = useState<"users" | "self" | "hotwords" | "feedback">("users");
  const [selfCls, setSelfCls] = useState<SelfClass[]>([]);
  const [users, setUsers] = useState<UserRow[] | null>(null);
  const [fb, setFb] = useState<Fb[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [roleBusy, setRoleBusy] = useState<string | null>(null);
  const [roleMsg, setRoleMsg] = useState<string | null>(null);

  // 교수자 지정/해제 — 확인 후 바꾸고, 표에 바로 반영
  const changeRole = async (u: UserRow) => {
    const next = u.role === "professor" ? "student" : "professor";
    const label = next === "professor" ? "교수자로 지정" : "교수자에서 해제(학생으로)";
    if (!window.confirm(`${u.email} (${u.name})\n→ ${label}할까요?\n바뀐 사람은 다시 로그인해야 화면이 바뀌어요.`)) return;
    setRoleBusy(u.id);
    setRoleMsg(null);
    try {
      const r = await fetch("/api/hsk-practice/admin", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: u.id, role: next }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "바꾸지 못했어요");
      setUsers((list) => (list ? list.map((x) => (x.id === u.id ? { ...x, role: next } : x)) : list));
      setRoleMsg(`${u.email} → ${next === "professor" ? "교수자" : "학생"}로 바꿨어요. 그 계정은 다시 로그인해야 적용돼요.`);
    } catch (e) {
      setRoleMsg((e as Error).message);
    } finally {
      setRoleBusy(null);
    }
  };

  useEffect(() => {
    fetch("/api/hsk-practice/admin", { cache: "no-store" })
      .then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || "불러오지 못했어요");
        setUsers(j.rows);
        setSelfCls(j.selfClasses ?? []);
      })
      .catch((e: Error) => setErr(e.message));
    fetch("/api/hsk-practice/feedback", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((j) => setFb(j.items));
  }, []);

  if (err) return <LoadState error={err} />;
  if (!users || !fb) return <LoadState />;

  const csv = () =>
    [COLS.map((c) => c[0]), ...users.map((u) => COLS.map((c) => c[1](u)))]
      .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n");
  const avg = fb.length ? (fb.reduce((a, x) => a + x.rating, 0) / fb.length).toFixed(1) : "-";

  return (
    <div className="space-y-4">
      <PageHead eyebrow="管理 · 운영자" title="학습 현황 · 피드백" />
      <Seg
        label="보기"
        options={[
          { value: "users", label: `가입자 ${users.length}명` },
          { value: "self", label: `개인 학습 ${selfCls.length}` },
          { value: "hotwords", label: "今日热词" },
          { value: "feedback", label: `피드백 ${fb.length}건` },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === "hotwords" ? (
        <AdminHotwords />
      ) : tab === "self" ? (
        <>
          <p className="text-[12.5px] leading-relaxed text-bodytx">
            가입할 때 계정마다 자동으로 생기는 &lsquo;개인 학습&rsquo; 반이에요. 반에 들어가지 않고 혼자 쓴 글이 여기에 쌓여요. 교수 화면에는 보이지 않고, 다른
            사람은 초대코드로 들어올 수 없어요.
          </p>
          <div className="overflow-x-auto rounded-xl2 border border-hairline bg-surface">
            <table className="w-full min-w-[640px] text-left text-[12.5px]">
              <thead className="bg-surface-2 text-muted">
                <tr>
                  {["주인 이메일", "이름", "역할", "생성일", "쓴 글", "최근 글", "본인 외 등록"].map((h) => (
                    <th key={h} scope="col" className="whitespace-nowrap px-2.5 py-2 font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {selfCls.map((c) => (
                  <tr key={c.id} className="border-t border-hairline">
                    <td className="whitespace-nowrap px-2.5 py-1.5 text-ink">{c.ownerEmail}</td>
                    <td className="whitespace-nowrap px-2.5 py-1.5 text-ink">{c.ownerName}</td>
                    <td className="whitespace-nowrap px-2.5 py-1.5 text-ink">{c.ownerRole === "professor" ? "교수" : "학생"}</td>
                    <td className="whitespace-nowrap px-2.5 py-1.5 tabular-nums text-ink">{c.created}</td>
                    <td className="whitespace-nowrap px-2.5 py-1.5 tabular-nums text-ink">{c.sessions}</td>
                    <td className="whitespace-nowrap px-2.5 py-1.5 tabular-nums text-ink">{c.lastSession}</td>
                    <td className={`whitespace-nowrap px-2.5 py-1.5 ${c.others.length ? "font-semibold text-seal" : "text-muted"}`}>
                      {c.others.length ? c.others.join(", ") : "없음"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : tab === "users" ? (
        <>
          <button
            type="button"
            className="hsk-btn ghost w-full py-2.5 text-[14px]"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(csv());
                setCopied(true);
              } catch {
                setCopied(false);
              }
            }}
          >
            {copied ? "복사했어요 — 스프레드시트에 붙여넣기" : "CSV로 복사"}
          </button>
          {roleMsg && <p className="rounded-lg bg-surface-2 px-3 py-2 text-[12.5px] text-ink">{roleMsg}</p>}
          <div className="overflow-x-auto rounded-xl2 border border-hairline bg-surface">
            <table className="w-full min-w-[1000px] text-left text-[12.5px]">
              <thead className="bg-surface-2 text-muted">
                <tr>
                  {COLS.map((c) => (
                    <th key={c[0]} scope="col" className="whitespace-nowrap px-2.5 py-2 font-semibold">
                      {c[0]}
                    </th>
                  ))}
                  <th scope="col" className="whitespace-nowrap px-2.5 py-2 font-semibold">
                    교수자 권한
                  </th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-t border-hairline">
                    {COLS.map((c) => (
                      <td key={c[0]} className="whitespace-nowrap px-2.5 py-1.5 tabular-nums text-ink">
                        {c[1](u)}
                      </td>
                    ))}
                    <td className="whitespace-nowrap px-2.5 py-1.5">
                      <button
                        type="button"
                        disabled={roleBusy === u.id}
                        onClick={() => void changeRole(u)}
                        className={`rounded-lg border px-2 py-1 text-[12px] font-semibold disabled:opacity-50 ${
                          u.role === "professor"
                            ? "border-seal text-seal hover:bg-seal-soft"
                            : "border-line2 text-bodytx hover:border-jade hover:text-jade"
                        }`}
                      >
                        {roleBusy === u.id ? "바꾸는 중…" : u.role === "professor" ? "교수자 해제" : "교수자로 지정"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <>
          <p className="text-[13px] text-bodytx">
            평균 별점 <b className="text-gold">★ {avg}</b>
          </p>
          <ul className="space-y-2">
            {fb.map((f) => (
              <li key={f.id} className="rounded-xl2 border border-hairline bg-surface p-3 text-[13px]">
                <p className="flex flex-wrap gap-2 text-[12px] text-muted">
                  <span className="text-gold">{"★".repeat(f.rating)}</span>
                  <span>{f.email || "-"}</span>
                  <span>{f.created_at.slice(0, 16).replace("T", " ")}</span>
                </p>
                {f.pros && <p className="mt-1 text-ink"><b>좋았던 점</b> {f.pros}</p>}
                {f.cons && <p className="mt-1 text-ink"><b>아쉬운 점</b> {f.cons}</p>}
                {f.suggestions && <p className="mt-1 text-ink"><b>바라는 기능</b> {f.suggestions}</p>}
              </li>
            ))}
            {!fb.length && <li className="text-center text-sm text-bodytx">아직 피드백이 없어요.</li>}
          </ul>
        </>
      )}
    </div>
  );
}
