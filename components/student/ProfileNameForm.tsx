"use client";

import { useState } from "react";
import { Card } from "@/components/student-ui";

// 설정 — 내 이름. 교수님·운영자 화면, 보낸 풀이에 이 이름이 보인다.
export default function ProfileNameForm({ initial }: { initial: string }) {
  const [name, setName] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const empty = !saved.trim();

  const save = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const r = await fetch("/api/account/name", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "저장하지 못했어요.");
      setSaved(j.name);
      setName(j.name);
      setMsg({ ok: true, text: "저장했어요. 교수님·운영자 화면에도 이 이름으로 보여요." });
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className={`p-4 text-left ${empty ? "ring-2 ring-seal/50" : ""}`}>
      <h2 id="profile-name" className="scroll-mt-20 text-base font-extrabold text-ink">
        내 이름
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-bodytx">
        {empty
          ? "아직 이름이 없어요. 교수님이 누가 보낸 풀이인지 알 수 있게 실명을 적어 주세요."
          : "교수님·운영자 화면과 보낸 풀이에 이 이름이 보여요."}
      </p>
      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={30}
          placeholder="예: 홍길동"
          aria-label="이름"
          className="min-w-0 flex-1 rounded-lg border border-line2 bg-surface px-3 py-2 text-[14px] text-ink"
        />
        <button type="submit" disabled={busy || !name.trim() || name.trim() === saved} className="hsk-btn px-4 text-[14px] disabled:opacity-50">
          {busy ? "저장 중…" : "저장"}
        </button>
      </form>
      {msg && <p className={`mt-2 text-[12.5px] ${msg.ok ? "text-jade" : "text-seal"}`}>{msg.text}</p>}
    </Card>
  );
}
