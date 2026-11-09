import ResetPasswordForm from "./ResetPasswordForm";

// 비밀번호 재설정 — 재설정 메일 링크 → /api/auth/callback(세션 생성) → 이 페이지.
export default function ResetPasswordPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-5 rounded-xl border border-slate-200 bg-surface p-6 shadow-sm">
        <div className="text-center">
          <h1 className="text-xl font-bold text-slate-900">새 비밀번호 설정</h1>
          <p className="mt-1 text-xs text-slate-500">앞으로 로그인할 때 쓸 비밀번호를 정해 주세요.</p>
        </div>
        <ResetPasswordForm />
      </div>
    </main>
  );
}
