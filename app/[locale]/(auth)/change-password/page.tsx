import type { Metadata } from "next";
import ChangePasswordForm from "./ChangePasswordForm";

export const metadata: Metadata = { title: "비밀번호 변경 · errornote" };

// 비밀번호 변경 — 학생(설정)·교수(상단 메뉴) 모두 여기로. 로그인 확인은 폼이 한다.
export default function ChangePasswordPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-5 rounded-xl border border-slate-200 bg-surface p-6 shadow-sm">
        <div className="text-center">
          <h1 className="text-xl font-bold text-slate-900">비밀번호 변경</h1>
          <p className="mt-1 text-xs text-slate-500">비밀번호가 유출된 것 같다면 바로 바꾸고 다른 기기 로그인을 끊어 주세요.</p>
        </div>
        <ChangePasswordForm />
      </div>
    </main>
  );
}
