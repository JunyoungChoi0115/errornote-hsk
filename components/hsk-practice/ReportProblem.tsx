"use client";

import { useState } from "react";
import { CircleAlert, Loader2 } from "lucide-react";
import type { QuizItem } from "@/lib/hsk-practice/types";

// 문제 카드 오른쪽의 느낌표 — 답·해설이 이상하면 운영자에게 보낸다.
// 홈 '?' 건의와 같은 통로(hsk_feedback)라 운영자 알림함과 /hsk-admin 피드백 탭에 바로 뜬다.

const plain = (s: string) => s.replace(/<br\s*\/?>/g, "\n").replace(/<[^>]+>/g, "");

export default function ReportProblem({ item, chosen }: { item: QuizItem; chosen: string | null }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  const send = async () => {
    setState("sending");
    // 운영자가 고칠 수 있게 문항 ID·본문·정답·학생 답을 함께 보낸다(서버가 2000자에서 자름 — 메모를 앞에)
    const text = [
      `문항 ID: ${item.id}`,
      `메모: ${note.trim() || "(없음)"}`,
      `정답: ${plain(item.o[item.a] ?? "")}`,
      `내 답: ${chosen ? plain(chosen) : "(풀기 전)"}`,
      `문제: ${plain(item.q)}`,
      item.tk?.length ? `낱말: ${item.tk.join(" / ")}` : item.o.length > 1 ? `보기: ${item.o.map(plain).join(" / ")}` : "",
      `해설: ${plain(item.e)}`,
    ]
      .filter(Boolean)
      .join("\n");
    try {
      const r = await fetch("/api/hsk-practice/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "suggest", category: "문제 오류", page: `문항 ${item.id}`, suggestions: text }),
      });
      setState(r.ok ? "sent" : "error");
    } catch {
      setState("error");
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="이 문제 신고하기"
        title="답이 이상해요"
        className="inline-flex items-center rounded-full p-1 text-muted hover:text-seal"
      >
        <CircleAlert size={18} aria-hidden />
      </button>
      {open && (
        <div className="w-full rounded-xl border border-hairline bg-surface-2 p-3 text-left font-normal">
          {state === "sent" ? (
            <p className="text-[13px] text-ink">보냈어요. 확인하고 고칠게요.</p>
          ) : (
            <>
              <label className="block text-[12.5px] font-bold text-ink">
                어떤 점이 이상한가요? (비워도 돼요)
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value.slice(0, 300))}
                  rows={2}
                  className="mt-1.5 w-full rounded-lg border border-line2 bg-surface p-2 text-[13px] font-normal text-ink"
                />
              </label>
              {state === "error" && <p className="mt-1 text-[12px] text-seal">보내지 못했어요. 다시 눌러 주세요.</p>}
              <button type="button" onClick={() => void send()} disabled={state === "sending"} className="hsk-btn ghost mt-2 inline-flex items-center gap-1 px-3 py-1.5 text-[12.5px]">
                {state === "sending" && <Loader2 size={13} className="animate-spin" aria-hidden />}
                문제 보내기
              </button>
            </>
          )}
        </div>
      )}
    </>
  );
}
