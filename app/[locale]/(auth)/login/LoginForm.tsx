"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { createBrowserClient } from "@/lib/supabase-browser";
import Button from "@/components/ui/Button";

interface Props {
  redirectTo?: string;
}

// 로그인 — 이메일+비밀번호(HSK 대비 사이트 통합으로 추가) 또는 Google.
// 이메일 가입 확인 메일의 링크도 /api/auth/callback 으로 돌아와 세션을 만든다(프로필 보장 포함).

// Google 로그인은 Supabase 에 Google 공급자를 연결한 뒤 NEXT_PUBLIC_GOOGLE_LOGIN=1 로 켠다.
// (연결 전에 누르면 "provider is not enabled" 오류가 나므로 기본은 숨김)
const GOOGLE_ENABLED = process.env.NEXT_PUBLIC_GOOGLE_LOGIN === "1";

function safeNext(next?: string): string {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/learn";
}

function authErrorText(message: string): string {
  if (/Invalid login credentials/i.test(message)) return "이메일 또는 비밀번호가 올바르지 않습니다.";
  if (/Email not confirmed/i.test(message)) return "가입 확인 메일의 링크를 먼저 눌러 주세요.";
  if (/already registered|already exists/i.test(message)) return "이미 가입된 이메일이에요. 로그인해 주세요.";
  if (/at least 6|Password should be/i.test(message)) return "비밀번호는 6자 이상이어야 해요.";
  if (/rate limit|too many/i.test(message)) return "요청이 너무 많아요. 잠시 후 다시 시도해 주세요.";
  return message;
}

export default function LoginForm({ redirectTo }: Props) {
  const t = useTranslations("auth.login");
  const [mode, setMode] = useState<"login" | "signup" | "reset">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const callbackUrl = (next = redirectTo) => {
    const callback = new URL("/api/auth/callback", window.location.origin);
    if (next) callback.searchParams.set("next", next);
    return callback.toString();
  };

  const signInWithGoogle = () => {
    // redirect 파라미터(보호 경로 진입 시 미들웨어가 부여)를 콜백의 next 로 전달해
    // 로그인 후 원래 가려던 경로로 복귀시킨다. 콜백에서 same-origin 검증함.
    return createBrowserClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callbackUrl() },
    });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const em = email.trim();
    if (mode === "reset") {
      if (!em) return setMsg({ ok: false, text: "가입한 이메일을 입력해 주세요." });
      setBusy(true);
      setMsg(null);
      try {
        // 메일 링크 → /api/auth/callback(세션 생성) → /reset-password 에서 새 비밀번호 설정
        const { error } = await createBrowserClient().auth.resetPasswordForEmail(em, {
          redirectTo: callbackUrl("/reset-password"),
        });
        if (error) throw error;
        setMsg({ ok: true, text: "비밀번호 재설정 메일을 보냈어요. 메일의 링크를 누르면 새 비밀번호를 정할 수 있어요." });
      } catch (err) {
        setMsg({ ok: false, text: authErrorText((err as Error).message || "처리하지 못했어요.") });
      } finally {
        setBusy(false);
      }
      return;
    }
    if (!em || !password) return setMsg({ ok: false, text: "이메일과 비밀번호를 입력해 주세요." });
    if (mode === "signup" && password.length < 6) return setMsg({ ok: false, text: "비밀번호는 6자 이상이어야 해요." });
    setBusy(true);
    setMsg(null);
    const supabase = createBrowserClient();
    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email: em, password });
        if (error) throw error;
        // 전체 새로고침으로 이동해 미들웨어가 새 세션 쿠키로 역할을 판단하게 한다.
        window.location.assign(safeNext(redirectTo));
        return;
      }
      const { data, error } = await supabase.auth.signUp({
        email: em,
        password,
        options: { emailRedirectTo: callbackUrl(), data: { name: name.trim() } },
      });
      if (error) throw error;
      // 운영자 알림(텔레그램) — 실패해도 가입에는 영향 없음
      if (data.user) void fetch("/api/auth/signed-up", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: data.user.id }) }).catch(() => undefined);
      if (data.session) {
        window.location.assign(safeNext(redirectTo));
        return;
      }
      setMsg({ ok: true, text: "가입 확인 메일을 보냈어요. 메일함의 링크를 누르면 바로 로그인돼요." });
      setMode("login");
    } catch (err) {
      setMsg({ ok: false, text: authErrorText((err as Error).message || "처리하지 못했어요.") });
    } finally {
      setBusy(false);
    }
  };

  const input =
    "w-full rounded-lg border border-slate-300 bg-surface px-3 py-2.5 text-[15px] text-ink outline-none focus:border-focus";

  return (
    <div className="space-y-4">
      <div role="tablist" aria-label="로그인 방식" className="flex rounded-xl border border-slate-200 bg-surface-2 p-1">
        {(
          [
            ["login", "로그인"],
            ["signup", "회원가입"],
          ] as const
        ).map(([m, label]) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m || (m === "login" && mode === "reset")}
            onClick={() => {
              setMode(m);
              setMsg(null);
            }}
            className={`flex-1 rounded-lg py-1.5 text-sm font-semibold ${mode === m || (m === "login" && mode === "reset") ? "bg-surface text-ink shadow-sm" : "text-bodytx"}`}
          >
            {label}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="space-y-3">
        {mode === "signup" && (
          <div>
            <label htmlFor="auth-name" className="mb-1 block text-xs font-semibold text-muted">
              이름(선택)
            </label>
            <input id="auth-name" value={name} onChange={(e) => setName(e.target.value)} className={input} autoComplete="name" />
          </div>
        )}
        <div>
          <label htmlFor="auth-email" className="mb-1 block text-xs font-semibold text-muted">
            이메일
          </label>
          <input
            id="auth-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={input}
            autoComplete="email"
            required
          />
        </div>
        {mode !== "reset" && (
        <div>
          <label htmlFor="auth-password" className="mb-1 block text-xs font-semibold text-muted">
            비밀번호{mode === "signup" ? " (6자 이상)" : ""}
          </label>
          <input
            id="auth-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={input}
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            required
          />
        </div>
        )}
        <button type="submit" disabled={busy} className="hsk-btn w-full">
          {busy ? "처리 중…" : mode === "login" ? "로그인" : mode === "signup" ? "가입하기" : "재설정 메일 보내기"}
        </button>
        {mode === "login" && (
          <button
            type="button"
            onClick={() => {
              setMode("reset");
              setMsg(null);
            }}
            className="block w-full text-center text-[12.5px] text-muted underline underline-offset-2 hover:text-ink"
          >
            비밀번호를 잊으셨나요?
          </button>
        )}
        {mode === "reset" && (
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setMsg(null);
            }}
            className="block w-full text-center text-[12.5px] text-muted underline underline-offset-2 hover:text-ink"
          >
            ← 로그인으로 돌아가기
          </button>
        )}
        {msg && (
          <p role="status" className={`text-[13px] ${msg.ok ? "text-jade" : "text-seal"}`}>
            {msg.text}
          </p>
        )}
      </form>

      {GOOGLE_ENABLED && (
        <>
          <div className="flex items-center gap-3 text-xs text-muted">
            <span className="h-px flex-1 bg-hairline" />
            또는
            <span className="h-px flex-1 bg-hairline" />
          </div>
          <Button type="button" variant="secondary" className="w-full" onClick={signInWithGoogle}>
            {t("google")}
          </Button>
        </>
      )}
    </div>
  );
}
