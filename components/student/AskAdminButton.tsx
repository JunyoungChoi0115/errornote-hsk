"use client";

import { useState } from "react";
import { HelpCircle, X } from "lucide-react";
import { usePathname } from "@/i18n/routing";

// 홈 오른쪽 아래 '?' — 운영자에게 바로 건의(버그·기능 제안·문제 오류). 운영자 화면 피드백 탭과 알림함으로 간다.
const CATS = ["버그 신고", "기능 제안", "문제·정답 오류", "기타"] as const;

export default function AskAdminButton() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [cat, setCat] = useState<(typeof CATS)[number]>("기능 제안");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const send = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const r = await fetch("/api/hsk-practice/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "suggest", category: cat, suggestions: text, page: pathname }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "보내지 못했어요.");
      setText("");
      setMsg({ ok: true, text: "운영자에게 보냈어요. 고마워요!" });
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          setMsg(null);
        }}
        aria-label="운영자에게 건의하기"
        title="운영자에게 건의하기"
        className="fixed bottom-[92px] right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full border border-hairline bg-surface text-seal shadow-hsk hover:bg-seal-soft md:bottom-[136px] md:right-6"
      >
        <HelpCircle size={24} aria-hidden />
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center" onClick={() => !busy && setOpen(false)}>
          <div role="dialog" aria-modal="true" aria-labelledby="ask-admin-title" className="w-full max-w-sm rounded-xl3 border border-hairline bg-surface p-5 shadow-hsk" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-2">
              <h2 id="ask-admin-title" className="text-base font-bold text-ink">
                운영자에게 건의하기
              </h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="닫기" className="rounded-full p-1 text-muted hover:text-ink">
                <X size={18} aria-hidden />
              </button>
            </div>
            <p className="mt-1 text-[12.5px] text-bodytx">불편한 점, 틀린 문제, 있었으면 하는 기능을 자유롭게 적어 주세요. 운영자가 바로 확인해요.</p>
            <div className="mt-3 flex flex-wrap gap-1.5" role="radiogroup" aria-label="건의 종류">
              {CATS.map((c) => (
                <button key={c} type="button" role="radio" aria-checked={cat === c} onClick={() => setCat(c)} className="hsk-chip">
                  {c}
                </button>
              ))}
            </div>
            <label htmlFor="ask-admin-text" className="sr-only">
              건의 내용
            </label>
            <textarea
              id="ask-admin-text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={2000}
              rows={5}
              placeholder="예) 연동문 12번 정답이 이상해요 / 단어장에 정렬 기능이 있으면 좋겠어요"
              className="mt-3 w-full rounded-lg border border-line2 bg-surface px-3 py-2 text-[14px] text-ink"
            />
            {msg && <p className={`mt-2 text-[12.5px] ${msg.ok ? "text-jade-dark" : "text-seal"}`}>{msg.text}</p>}
            <button type="button" disabled={busy || !text.trim()} onClick={() => void send()} className="hsk-btn mt-3 w-full py-2.5 text-[14px]">
              {busy ? "보내는 중…" : "보내기"}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
