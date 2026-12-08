"use client";

import { useEffect, useState } from "react";
import { PageHead, LoadState, Seg } from "./ui";
import AdminHotwords from "./AdminHotwords";
import QuestionEditor from "./QuestionEditor";
import { GUEST_TTL_HOURS, isGuestEmail } from "@/lib/guest";

// 운영자 화면 — 전체 가입자 HSK 학습 현황 시트 + 피드백 모아보기 + 쪽지 보내기 (hsk_admins 에 등록된 계정만).

const noName = (u: { name: string }) => !u.name.trim() || u.name.trim() === "-";

// 쪽지 틀 — 고르면 제목·내용·바로가기가 채워진다
const TEMPLATES: { id: string; label: string; title: string; body: string; link: string }[] = [
  {
    id: "name",
    label: "이름 적어 달라고 하기",
    title: "이름을 적어 주세요",
    body: "안녕하세요, errornote 운영자예요.\n아직 계정에 이름이 없어서 교수님이 누가 보낸 풀이인지 알기 어려워요.\n아래 '바로 가기'를 눌러 설정 > 내 이름에 실명을 적어 주세요. 고마워요!",
    link: "/settings#profile-name",
  },
  { id: "free", label: "직접 쓰기", title: "", body: "", link: "" },
];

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
  rating: number | null;
  kind?: string;
  category?: string | null;
  page?: string | null;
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
  const [tab, setTab] = useState<"users" | "self" | "hotwords" | "feedback" | "questions">("users");
  // 신고 카드에서 '고치기'를 누른 문항(피드백 id → 열림) / 문제 수정 탭에서 찾은 문항 ID
  const [editing, setEditing] = useState<string | null>(null);
  const [findId, setFindId] = useState("");
  const [openId, setOpenId] = useState("");
  // 알림에서 ?tab=feedback 으로 들어오면 피드백(건의) 탭부터
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("tab") === "feedback") setTab("feedback");
  }, []);
  const [selfCls, setSelfCls] = useState<SelfClass[]>([]);
  const [users, setUsers] = useState<UserRow[] | null>(null);
  const [fb, setFb] = useState<Fb[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [roleBusy, setRoleBusy] = useState<string | null>(null);
  const [roleMsg, setRoleMsg] = useState<string | null>(null);
  // 쪽지 — 받는 사람 고르기, 이름 없는 사람만 보기
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [onlyNoName, setOnlyNoName] = useState(false);
  const [mTitle, setMTitle] = useState("");
  const [mBody, setMBody] = useState("");
  const [mLink, setMLink] = useState("");
  const [mBusy, setMBusy] = useState(false);
  const [mMsg, setMMsg] = useState<{ ok: boolean; text: string } | null>(null);
  // 게스트 계정 — 숨기기, 삭제
  const [hideGuests, setHideGuests] = useState(false);
  const [delBusy, setDelBusy] = useState<string | null>(null);
  const [delMsg, setDelMsg] = useState<string | null>(null);
  const togglePick = (id: string) =>
    setPicked((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const applyTemplate = (id: string) => {
    const t = TEMPLATES.find((x) => x.id === id);
    if (!t) return;
    setMTitle(t.title);
    setMBody(t.body);
    setMLink(t.link);
  };
  const sendMessage = async () => {
    if (!picked.size || !mBody.trim()) return;
    if (!window.confirm(`${picked.size}명에게 쪽지를 보낼까요?`)) return;
    setMBusy(true);
    setMMsg(null);
    try {
      const r = await fetch("/api/hsk-practice/admin/message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userIds: [...picked], title: mTitle, body: mBody, link: mLink || undefined }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "보내지 못했어요.");
      setMMsg({ ok: true, text: `${j.sent}명에게 보냈어요. 받는 사람의 홈 맨 위와 🔔 알림함에 떠요.` });
      setPicked(new Set());
    } catch (e) {
      setMMsg({ ok: false, text: (e as Error).message });
    } finally {
      setMBusy(false);
    }
  };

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

  // 게스트 삭제 — target 이 없으면 전체
  const removeGuests = async (target?: UserRow) => {
    const what = target ? `${target.name} 계정` : "게스트 계정 전체";
    if (!window.confirm(`${what}을 삭제할까요?\n학습 기록도 함께 지워지고 되돌릴 수 없어요.`)) return;
    setDelBusy(target?.id ?? "all");
    setDelMsg(null);
    try {
      const r = await fetch("/api/hsk-practice/admin", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(target ? { userId: target.id } : { all: true }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "지우지 못했어요");
      const gone = new Set<string>(j.deleted);
      const goneEmails = new Set((users ?? []).filter((u) => gone.has(u.id)).map((u) => u.email));
      setUsers((list) => (list ? list.filter((u) => !gone.has(u.id)) : list));
      setSelfCls((list) => list.filter((c) => !goneEmails.has(c.ownerEmail)));
      setPicked((s) => new Set([...s].filter((id) => !gone.has(id))));
      setDelMsg(`게스트 ${gone.size}명을 삭제했어요.${j.failed ? ` ${j.failed}명은 지우지 못했어요.` : ""}`);
    } catch (e) {
      setDelMsg((e as Error).message);
    } finally {
      setDelBusy(null);
    }
  };

  useEffect(() => {
    fetch("/api/hsk-practice/admin", { cache: "no-store" })
      .then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || `불러오지 못했어요 (응답 ${r.status})`);
        setUsers(j.rows);
        setSelfCls(j.selfClasses ?? []);
      })
      .catch((e: Error) => setErr(e.message === "Failed to fetch" ? "불러오지 못했어요 (네트워크 연결 확인)" : e.message));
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
  const guestCount = users.filter((u) => isGuestEmail(u.email)).length;
  const shown = users.filter((u) => (!onlyNoName || noName(u)) && (!hideGuests || !isGuestEmail(u.email)));
  const noNameCount = users.filter(noName).length;
  const rated = fb.filter((x) => x.rating);
  const avg = rated.length ? (rated.reduce((a, x) => a + (x.rating ?? 0), 0) / rated.length).toFixed(1) : "-";
  const suggestCount = fb.filter((x) => x.kind === "suggest").length;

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
          { value: "questions", label: "문제 수정" },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === "questions" ? (
        <div className="space-y-3">
          <p className="text-[13px] text-bodytx">
            문항 ID(예: <code>fin_le_g1</code>)를 넣고 정답·허용 답·해설을 고쳐 올려요. 신고 카드의 <b>문제 고치기</b>를 눌러도 같은 화면이 열려요. 저장하면 모든 학생에게 바로 반영돼요.
          </p>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              setOpenId(findId.trim());
            }}
          >
            <input value={findId} onChange={(e) => setFindId(e.target.value)} placeholder="문항 ID" className="min-w-0 flex-1 rounded-lg border border-line2 bg-surface px-2.5 py-1.5 text-[13px] text-ink" />
            <button type="submit" className="hsk-btn px-3 py-1.5 text-[12.5px]">
              불러오기
            </button>
          </form>
          {openId && <QuestionEditor key={openId} qid={openId} onClose={() => setOpenId("")} />}
        </div>
      ) : tab === "hotwords" ? (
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

          {/* 게스트 계정 */}
          <section aria-label="게스트 계정" className="space-y-2 rounded-xl2 border border-hairline bg-surface p-3">
            <p className="text-[14px] font-bold text-ink">게스트 계정 {guestCount}명</p>
            <p className="text-[12px] text-muted">
              QR로 들어온 계정은 {GUEST_TTL_HOURS}시간이 지나면 접속이 끊기고 자동으로 삭제돼요.
            </p>
            <div className="flex flex-wrap gap-1.5">
              <button type="button" className="hsk-chip" aria-pressed={hideGuests} onClick={() => setHideGuests((v) => !v)}>
                게스트 숨기기
              </button>
              <button
                type="button"
                disabled={!guestCount || delBusy !== null}
                onClick={() => void removeGuests()}
                className="rounded-lg border border-seal px-2.5 py-1 text-[12px] font-semibold text-seal hover:bg-seal-soft disabled:opacity-50"
              >
                {delBusy === "all" ? "삭제하는 중…" : "게스트 전체 삭제"}
              </button>
            </div>
            {delMsg && (
              <p role="status" className="text-[12.5px] text-ink">
                {delMsg}
              </p>
            )}
          </section>

          {/* 쪽지 보내기 */}
          <section aria-label="쪽지 보내기" className="space-y-2 rounded-xl2 border border-hairline bg-surface p-3">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[14px] font-bold text-ink">📮 쪽지 보내기</p>
              <span className="text-[12px] text-muted">표에서 받는 사람을 체크하세요 · 지금 {picked.size}명</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button type="button" className="hsk-chip" aria-pressed={onlyNoName} onClick={() => setOnlyNoName((v) => !v)}>
                이름 없는 사람만 보기 {noNameCount}
              </button>
              <button type="button" className="hsk-chip" onClick={() => setPicked(new Set(users.filter(noName).map((u) => u.id)))}>
                이름 없는 사람 모두 고르기
              </button>
              <button type="button" className="hsk-chip" onClick={() => setPicked(new Set(shown.map((u) => u.id)))}>
                보이는 사람 모두 고르기
              </button>
              {picked.size > 0 && (
                <button type="button" className="hsk-chip" onClick={() => setPicked(new Set())}>
                  고른 것 비우기
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              <span className="self-center text-[12px] text-muted">틀</span>
              {TEMPLATES.map((t) => (
                <button key={t.id} type="button" className="hsk-chip" onClick={() => applyTemplate(t.id)}>
                  {t.label}
                </button>
              ))}
            </div>
            <input
              value={mTitle}
              onChange={(e) => setMTitle(e.target.value)}
              maxLength={60}
              placeholder="제목(선택)"
              aria-label="쪽지 제목"
              className="w-full rounded-lg border border-line2 bg-surface px-3 py-2 text-[13.5px] text-ink"
            />
            <textarea
              value={mBody}
              onChange={(e) => setMBody(e.target.value)}
              maxLength={1000}
              rows={4}
              placeholder="쪽지 내용"
              aria-label="쪽지 내용"
              className="w-full rounded-lg border border-line2 bg-surface px-3 py-2 text-[13.5px] leading-relaxed text-ink"
            />
            <input
              value={mLink}
              onChange={(e) => setMLink(e.target.value)}
              placeholder="바로 가기 주소(선택) — 예: /settings#profile-name"
              aria-label="바로 가기 주소"
              className="w-full rounded-lg border border-line2 bg-surface px-3 py-2 text-[12.5px] text-ink"
            />
            <button
              type="button"
              disabled={mBusy || !picked.size || !mBody.trim()}
              onClick={() => void sendMessage()}
              className="hsk-btn w-full py-2.5 text-[14px] disabled:opacity-50"
            >
              {mBusy ? "보내는 중…" : `${picked.size}명에게 쪽지 보내기`}
            </button>
            {mMsg && <p className={`text-[12.5px] ${mMsg.ok ? "text-jade" : "text-seal"}`}>{mMsg.text}</p>}
          </section>
          <div className="overflow-x-auto rounded-xl2 border border-hairline bg-surface">
            <table className="w-full min-w-[1000px] text-left text-[12.5px]">
              <thead className="bg-surface-2 text-muted">
                <tr>
                  <th scope="col" className="px-2.5 py-2 font-semibold">
                    <span className="sr-only">쪽지 받는 사람</span>📮
                  </th>
                  {COLS.map((c) => (
                    <th key={c[0]} scope="col" className="whitespace-nowrap px-2.5 py-2 font-semibold">
                      {c[0]}
                    </th>
                  ))}
                  <th scope="col" className="whitespace-nowrap px-2.5 py-2 font-semibold">
                    권한 · 삭제
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.map((u) => (
                  <tr key={u.id} className={`border-t border-hairline ${picked.has(u.id) ? "bg-gold/10" : ""}`}>
                    <td className="px-2.5 py-1.5">
                      <input
                        type="checkbox"
                        checked={picked.has(u.id)}
                        onChange={() => togglePick(u.id)}
                        aria-label={`${u.email}에게 쪽지`}
                        className="h-4 w-4 accent-[var(--color-seal)]"
                      />
                    </td>
                    {COLS.map((c) => (
                      <td
                        key={c[0]}
                        className={`whitespace-nowrap px-2.5 py-1.5 tabular-nums ${c[0] === "이름" && noName(u) ? "font-semibold text-seal" : "text-ink"}`}
                      >
                        {c[0] === "이름" && noName(u) ? "(이름 없음)" : c[1](u)}
                      </td>
                    ))}
                    <td className="whitespace-nowrap px-2.5 py-1.5">
                      {isGuestEmail(u.email) ? (
                        <button
                          type="button"
                          disabled={delBusy !== null}
                          onClick={() => void removeGuests(u)}
                          className="rounded-lg border border-seal px-2 py-1 text-[12px] font-semibold text-seal hover:bg-seal-soft disabled:opacity-50"
                        >
                          {delBusy === u.id ? "삭제하는 중…" : "게스트 삭제"}
                        </button>
                      ) : (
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
                      )}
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
            평균 별점 <b className="text-gold">★ {avg}</b> · 💬 건의 {suggestCount}건
          </p>
          <ul className="space-y-2">
            {fb.map((f) => (
              <li key={f.id} className="rounded-xl2 border border-hairline bg-surface p-3 text-[13px]">
                <p className="flex flex-wrap gap-2 text-[12px] text-muted">
                  {f.kind === "suggest" ? (
                    <span className="rounded-full bg-blue-soft px-2 font-bold text-blue">💬 건의{f.category ? ` · ${f.category}` : ""}</span>
                  ) : (
                    <span className="text-gold">{"★".repeat(f.rating ?? 0)}</span>
                  )}
                  {f.page && <span>화면 {f.page}</span>}
                  <span>{f.email || "-"}</span>
                  <span>{f.created_at.slice(0, 16).replace("T", " ")}</span>
                </p>
                {f.pros && <p className="mt-1 text-ink"><b>좋았던 점</b> {f.pros}</p>}
                {f.cons && <p className="mt-1 text-ink"><b>아쉬운 점</b> {f.cons}</p>}
                {f.suggestions && (f.kind === "suggest" ? <p className="mt-1 whitespace-pre-line text-ink">{f.suggestions}</p> : <p className="mt-1 text-ink"><b>바라는 기능</b> {f.suggestions}</p>)}
                {f.category === "문제 오류" && (() => {
                  const qid = /문항 ID:\s*(\S+)/.exec(f.suggestions ?? "")?.[1];
                  if (!qid) return null;
                  return editing === f.id ? (
                    <div className="mt-2">
                      <QuestionEditor qid={qid} onClose={() => setEditing(null)} />
                    </div>
                  ) : (
                    <button type="button" onClick={() => setEditing(f.id)} className="hsk-btn mt-2 px-3 py-1.5 text-[12.5px]">
                      ✏️ 문제 고치기
                    </button>
                  );
                })()}
              </li>
            ))}
            {!fb.length && <li className="text-center text-sm text-bodytx">아직 피드백이 없어요.</li>}
          </ul>
        </>
      )}
    </div>
  );
}
