import type { Metadata } from "next";
import SolveHistory from "@/components/hsk-practice/SolveHistory";

export const metadata: Metadata = { title: "풀이 이력 · errornote" };

export default function Page() {
  return <SolveHistory />;
}
