"use client";

import { useState } from "react";
import { Star } from "lucide-react";

// 별점·의견 보내기(설정 화면). 운영자는 /hsk-admin 에서 모아 본다.
export default function FeedbackForm() {
  const [rating, setRating] = useState(0);
  const [pros, setPros] = useState("");
  const [cons, setCons] = useState("");
  const [wish, setWish] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <form
      className="space-y-3 rounded-xl2 border border-hairline bg-surface p-4 shadow-hsk"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!rating) return setMsg({ ok: false, text: "별점을 선택해 주세요." });
        setBusy(true);
        setMsg(null);
        try {
          const r = await fetch("/api/hsk-practice/feedback", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ rating, pros, cons, suggestions: wish }),
          });
          const j = await r.json().catch(() => ({}));
          if (!r.ok) throw new Error(j.error || "전송에 실패했어요.");
          setMsg({ ok: true, text: "소중한 의견 감사합니다!" });
          setRating(0);
          setPros("");
          setCons("");
          setWish("");
        } catch (err) {
          setMsg({ ok: false, text: (err as Error).message });
        } finally {
          setBusy(false);
        }
      }}
    >
      <h2 className="text-base font-semibold text-ink">의견 보내기</h2>
      <div role="radiogroup" aria-label="별점" className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={rating === n}
            aria-label={`${n}점`}
            onClick={() => setRating(n)}
            className={n <= rating ? "text-gold" : "text-line2"}
          >
            <Star size={26} fill={n <= rating ? "currentColor" : "none"} />
          </button>
        ))}
      </div>
      {(
        [
          ["fb-pros", "좋았던 점", pros, setPros],
          ["fb-cons", "아쉬운 점", cons, setCons],
          ["fb-wish", "바라는 기능", wish, setWish],
        ] as const
      ).map(([id, label, val, set]) => (
        <div key={id}>
          <label htmlFor={id} className="mb-1 block text-[12px] font-semibold text-muted">
            {label}
          </label>
          <textarea
            id={id}
            rows={2}
            value={val}
            maxLength={2000}
            onChange={(e) => set(e.target.value)}
            className="w-full rounded-xl border border-line2 bg-surface px-3 py-2 text-[14px] text-ink outline-none focus:border-focus"
          />
        </div>
      ))}
      <button type="submit" disabled={busy} className="hsk-btn w-full">
        {busy ? "보내는 중…" : "보내기"}
      </button>
      {msg && <p className={`text-[12.5px] ${msg.ok ? "text-jade" : "text-seal"}`}>{msg.text}</p>}
    </form>
  );
}
