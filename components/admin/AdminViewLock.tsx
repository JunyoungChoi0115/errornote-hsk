"use client";

import { useEffect, useState } from "react";

// 운영자 보기 코드 — 코드를 넣은 브라우저에서만 숨긴 기능이 보인다(30일 유지, '다시 숨기기'로 바로 끔).
export default function AdminViewLock() {
  const [st, setSt] = useState<{ hasCode: boolean; unlocked: boolean } | null>(null);
  const [code, setCode] = useState("");
  const [cur, setCur] = useState("");
  const [changing, setChanging] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/admin/view-code", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then(setSt)
      .catch(() => setSt(null));
  }, []);
  if (!st) return null; // 운영자가 아니면 안 보임

  const post = async (body: Record<string, string>, after?: string) => {
    setBusy(true);
    setMsg(null);
    try {
      const r = await fetch("/api/admin/view-code", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setCode("");
      setCur("");
      setChanging(false);
      setMsg(after ?? null);
      // 메뉴·화면이 바로 바뀌도록 새로고침
      setTimeout(() => window.location.reload(), 500);
    } catch (e) {
      setMsg((e as Error).message || "실패했어요");
    } finally {
      setBusy(false);
    }
  };

  const input = "w-full rounded-lg border border-line2 bg-surface px-3 py-2 text-[14px] text-ink";

  return (
    <section className="hsk-card space-y-3 p-4" aria-labelledby="av-title">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="av-title" className="min-w-0 flex-1 text-[16px] font-extrabold text-ink">
          🔑 운영자 보기
        </h2>
        <span className={`rounded-full px-2.5 py-1 text-[12px] font-bold ${st.unlocked ? "bg-gold/25 text-gold-dark" : "bg-ivory text-muted"}`}>
          {st.unlocked ? "켜짐 — 숨긴 기능이 보여요" : "꺼짐 — 학생과 같은 화면"}
        </span>
      </div>
      <p className="text-[12.5px] text-bodytx">
        숨긴 기능은 운영자라도 코드를 넣은 브라우저에서만 보여요. 한 번 넣으면 이 브라우저에서 30일 동안 유지되고, 코드를 바꾸면 다른 기기는 모두 다시 잠겨요.
      </p>

      {!st.hasCode ? (
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            void post({ action: "set", code }, "코드를 정하고 운영자 보기를 켰어요.");
          }}
        >
          <label htmlFor="av-new" className="block text-[12px] font-semibold text-muted">
            처음 쓸 코드 정하기 (6자 이상, 잊지 않게 따로 적어 두세요)
          </label>
          <input id="av-new" type="password" autoComplete="new-password" value={code} onChange={(e) => setCode(e.target.value)} className={input} />
          <button type="submit" disabled={busy || code.trim().length < 6} className="hsk-btn w-full disabled:opacity-50">
            코드 정하기
          </button>
        </form>
      ) : st.unlocked && !changing ? (
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={busy} onClick={() => void post({ action: "lock" }, "다시 숨겼어요.")} className="hsk-btn">
            🔒 다시 숨기기
          </button>
          <button type="button" onClick={() => setChanging(true)} className="hsk-btn ghost">
            코드 바꾸기
          </button>
        </div>
      ) : changing ? (
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            void post({ action: "set", current: cur, code }, "코드를 바꿨어요.");
          }}
        >
          <input type="password" aria-label="지금 코드" placeholder="지금 코드" value={cur} onChange={(e) => setCur(e.target.value)} className={input} />
          <input type="password" aria-label="새 코드" placeholder="새 코드 (6자 이상)" autoComplete="new-password" value={code} onChange={(e) => setCode(e.target.value)} className={input} />
          <div className="flex gap-2">
            <button type="submit" disabled={busy || code.trim().length < 6 || !cur} className="hsk-btn disabled:opacity-50">
              바꾸기
            </button>
            <button type="button" onClick={() => setChanging(false)} className="hsk-btn ghost">
              취소
            </button>
          </div>
        </form>
      ) : (
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void post({ action: "unlock", code }, "운영자 보기를 켰어요.");
          }}
        >
          <input type="password" aria-label="운영자 보기 코드" placeholder="코드 입력" autoComplete="current-password" value={code} onChange={(e) => setCode(e.target.value)} className={input} />
          <button type="submit" disabled={busy || !code} className="hsk-btn shrink-0 disabled:opacity-50">
            켜기
          </button>
        </form>
      )}
      {msg && (
        <p role="status" className="text-[12.5px] font-semibold text-seal">
          {msg}
        </p>
      )}
    </section>
  );
}
