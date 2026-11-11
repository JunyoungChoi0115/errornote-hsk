"use client";
import { useEffect, useState } from "react";
import { createBrowserClient } from "@/lib/supabase-browser";

// 로그인한 상태에서 비밀번호 바꾸기 — 지금 비밀번호를 한 번 더 확인하고(유출 대비),
// 바꾼 뒤에는 다른 기기의 로그인을 모두 끊는다(이 기기만 유지).
export default function ChangePasswordForm() {
  const [user, setUser] = useState<{ email: string; hasPw: boolean } | null | undefined>(undefined);
  const [cur, setCur] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [others, setOthers] = useState(true);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    createBrowserClient()
      .auth.getUser()
      .then(({ data }) => {
        const u = data.user;
        if (!u?.email) return setUser(null);
        const providers = (u.identities ?? []).map((i) => i.provider);
        setUser({ email: u.email, hasPw: providers.length === 0 || providers.includes("email") });
      });
  }, []);

  if (user === undefined) return <p className="text-center text-sm text-muted">확인 중…</p>;
  if (user === null) {
    return (
      <div className="space-y-3 text-center text-sm text-bodytx">
        <p>로그인한 뒤에 비밀번호를 바꿀 수 있어요. 비밀번호가 기억나지 않으면 로그인 화면의 ‘비밀번호 찾기’로 재설정 메일을 받아 주세요.</p>
        <a href="/login" className="hsk-btn block w-full">
          로그인 화면으로
        </a>
      </div>
    );
  }

  const input = "w-full rounded-lg border border-slate-300 bg-surface px-3 py-2.5 text-[15px] text-ink outline-none focus:border-focus";

  return (
    <form
      className="space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        if (user.hasPw && !cur) return setMsg({ ok: false, text: "지금 쓰는 비밀번호를 입력해 주세요." });
        if (pw.length < 8) return setMsg({ ok: false, text: "새 비밀번호는 8자 이상으로 정해 주세요." });
        if (pw !== pw2) return setMsg({ ok: false, text: "새 비밀번호 두 칸이 서로 달라요." });
        if (user.hasPw && pw === cur) return setMsg({ ok: false, text: "지금과 다른 비밀번호를 써 주세요." });
        setBusy(true);
        setMsg(null);
        const sb = createBrowserClient();
        try {
          if (user.hasPw) {
            // 지금 비밀번호 확인 — 맞으면 이 기기의 세션이 새로 발급될 뿐 다른 변화는 없다
            const { error } = await sb.auth.signInWithPassword({ email: user.email, password: cur });
            if (error) throw new Error("지금 비밀번호가 맞지 않아요.");
          }
          const { error } = await sb.auth.updateUser({ password: pw });
          if (error) {
            throw new Error(/different from the old/i.test(error.message) ? "이전과 다른 비밀번호를 써 주세요." : /weak|short/i.test(error.message) ? "더 길고 복잡한 비밀번호를 써 주세요." : error.message);
          }
          if (others) await sb.auth.signOut({ scope: "others" });
          setCur("");
          setPw("");
          setPw2("");
          setMsg({ ok: true, text: others ? "비밀번호를 바꿨어요. 다른 기기의 로그인은 모두 끊었어요." : "비밀번호를 바꿨어요." });
        } catch (err) {
          setMsg({ ok: false, text: (err as Error).message });
        } finally {
          setBusy(false);
        }
      }}
    >
      <p className="rounded-lg bg-ivory px-3 py-2 text-[12.5px] text-bodytx">
        계정 <b className="text-ink">{user.email}</b>
      </p>
      {user.hasPw ? (
        <div>
          <label htmlFor="cur-pw" className="mb-1 block text-xs font-semibold text-muted">
            지금 비밀번호
          </label>
          <input id="cur-pw" type="password" autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} className={input} required />
        </div>
      ) : (
        <p className="text-[12.5px] text-bodytx">소셜 계정으로 가입해 아직 비밀번호가 없어요. 여기서 정하면 이메일+비밀번호로도 로그인할 수 있어요.</p>
      )}
      <div>
        <label htmlFor="new-pw" className="mb-1 block text-xs font-semibold text-muted">
          새 비밀번호 (8자 이상)
        </label>
        <input id="new-pw" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} className={input} required />
      </div>
      <div>
        <label htmlFor="new-pw2" className="mb-1 block text-xs font-semibold text-muted">
          새 비밀번호 확인
        </label>
        <input id="new-pw2" type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} className={input} required />
      </div>
      <label className="flex items-start gap-2 text-[13px] text-bodytx">
        <input type="checkbox" checked={others} onChange={(e) => setOthers(e.target.checked)} className="mt-0.5" />
        <span>다른 기기에서 로그인된 것도 모두 끊기 (비밀번호가 유출됐을 때 권장)</span>
      </label>
      <button type="submit" disabled={busy} className="hsk-btn w-full">
        {busy ? "바꾸는 중…" : "비밀번호 바꾸기"}
      </button>
      {msg && (
        <p role="status" className={`text-[13px] font-semibold ${msg.ok ? "text-jade" : "text-seal"}`}>
          {msg.text}
        </p>
      )}
      <button type="button" onClick={() => history.back()} className="block w-full text-center text-[12.5px] text-muted underline">
        돌아가기
      </button>
    </form>
  );
}
