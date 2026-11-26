import type { Metadata } from "next";
import Hsk30Client from "@/components/hsk-practice/Hsk30Client";

// HSK 3.0 시범 화면 — 운영자만 보임(lib/features.ts 'hsk30', 기본값 운영자만).
export const metadata: Metadata = { title: "HSK 3.0 시범 · errornote" };

export default function Page() {
  return <Hsk30Client />;
}
