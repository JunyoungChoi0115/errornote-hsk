import type { Metadata } from "next";
import AdminClient from "@/components/hsk-practice/AdminClient";
import FeatureFlagsPanel from "@/components/admin/FeatureFlagsPanel";
import AdminViewLock from "@/components/admin/AdminViewLock";

// HSK 대비 사이트(hskpractice100)에서 옮긴 화면 — 실제 내용은 클라이언트 컴포넌트가 그린다.
// 맨 위에 기능 공개 관리(운영자만 보임)를 둔다.
export const metadata: Metadata = { title: "운영자 · errornote" };

export default function Page() {
  return (
    <div className="space-y-6">
      <AdminViewLock />
      <FeatureFlagsPanel />
      <AdminClient />
    </div>
  );
}
