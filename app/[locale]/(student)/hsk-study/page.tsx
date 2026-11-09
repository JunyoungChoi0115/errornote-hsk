import type { Metadata } from "next";
import StudyClient from "@/components/hsk-practice/StudyClient";

// HSK 대비 사이트(hskpractice100)에서 옮긴 화면 — 실제 내용은 클라이언트 컴포넌트가 그린다.
export const metadata: Metadata = { title: "HSK 단어 학습 · errornote" };

export default function Page() {
  return <StudyClient />;
}
