import type { Metadata } from "next";
import FriendsClient from "@/components/hsk-practice/FriendsClient";

// HSK 대비 사이트(hskpractice100)에서 옮긴 화면 — 실제 내용은 클라이언트 컴포넌트가 그린다.
export const metadata: Metadata = { title: "친구와 비교 · errornote" };

export default function Page() {
  return <FriendsClient />;
}
