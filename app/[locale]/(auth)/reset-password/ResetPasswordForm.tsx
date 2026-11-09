"use client";
import { useEffect, useState } from "react";
import { createBrowserClient } from "@/lib/supabase-browser";

export default function ResetPasswordForm() {
  const [ready, setReady] = useState<boolean | null>(null);
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // 메일 링크로 들어와 세션이 있어야 비밀번호를 바꿀 수 있다
  useEffect(() => {
    createBrowserClient()
      .auth.getUser()
      .then(({ data }) => setReady(!!data.user));
  }, []);

  if (ready === null) return <p className="text-center text-sm text-muted">확인 중…</p>;
  if (!ready) {
    return (
      <div className="space-y-3 text-center text-sm text-bodytx">
        <p>재설정 링크가 만료됐거나 다른 기기에서 열렸어요. 로그인 화면에서 재설정 메일을 다시 받아 주세요.</p>
        <a href="/login" className="hsk-btn block w-full">
          로그인 화면으로
        </a>
      </div>
    );
  }

  const input =
    "w-full rounded-lg border border-slate-300 bg-surface px-3 py-2.5 text-[15px] text-ink outline-none focus:border-focus";

  return (
    <form
      className="space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        if (pw.length < 6) return setMsg({ ok: false, text: "비밀번호는 6자 이상이어야 해요." });
        if (pw !== pw2) return setMsg({ ok: false, text: "두 비밀번호가 서로 달라요." });
        setBusy(true);
        setMsg(null);
        const { error } = await createBrowserClient().auth.updateUser({ password: pw });
        setBusy(false);
        if (error) {
          setMsg({
            ok: false,
            text: /different from the old/i.test(error.message) ? "이전과 다른 비밀번호를 써 주세요." : error.message,
          });
          return;
        }
        setMsg({ ok: true, text: "비밀번호를 바꿨어요. 학습 화면으로 이동합니다…" });
        setTimeout(() => window.location.assign("/learn"), 900);
      }}
    >
      <div>
        <label htmlFor="new-pw" className="mb-1 block text-xs font-semibold text-muted">
          새 비밀번호 (6자 이상)
        </label>
        <input id="new-pw" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} className={input} required />
      </div>
      <div>
        <label htmlFor="new-pw2" className="mb-1 block text-xs font-semibold text-muted">
          새 비밀번호 확인
        </label>
        <input id="new-pw2" type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} className={input} required />
      </div>
      <button type="submit" disabled={busy} className="hsk-btn w-full">
        {busy ? "바꾸는 중…" : "비밀번호 바꾸기"}
      </button>
      {msg && (
        <p role="status" className={`text-[13px] ${msg.ok ? "text-jade" : "text-seal"}`}>
          {msg.text}
        </p>
      )}
    </form>
  );
}
