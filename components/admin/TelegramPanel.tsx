"use client";

import { useEffect, useState } from "react";

// 운영자 텔레그램 알림 연결 — 상태 확인, 채팅 ID 찾기, 시험 메시지
type S = { hasToken: boolean; hasChat: boolean; ready: boolean; chats: { id: number; name: string }[] };

export default function TelegramPanel() {
  const [s, setS] = useState<S | null>(null);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const load = () =>
    fetch("/api/admin/telegram", { cache: "no-store" })
      .then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || "불러오지 못했어요.");
        setS(j as S);
      })
      .catch((e: Error) => setErr(e.message));
  useEffect(() => {
    void load();
  }, []);
  if (err) return null; // 운영자가 아니면 안 보인다
  if (!s) return null;
  const test = async () => {
    setMsg("");
    const r = await fetch("/api/admin/telegram", { method: "POST" });
    const j = await r.json().catch(() => ({}));
    setMsg(r.ok ? "시험 메시지를 보냈어요. 텔레그램을 확인해 보세요." : j.error || "보내지 못했어요.");
  };
  return (
    <section className="rounded-xl3 border border-hairline bg-surface p-4 text-[13px]">
      <h2 className="text-base font-bold text-ink">텔레그램 알림</h2>
      <p className="mt-1 text-bodytx">새 건의 · 과제(풀이) 제출 · 새 가입이 생기면 운영자 텔레그램으로 알려요.</p>
      <ul className="mt-2 space-y-1">
        <li>{s.hasToken ? "✅" : "⬜"} 봇 토큰 (TELEGRAM_BOT_TOKEN)</li>
        <li>{s.hasChat ? "✅" : "⬜"} 받을 채팅 ID (TELEGRAM_CHAT_ID)</li>
      </ul>
      {s.hasToken && !s.hasChat && (
        <div className="mt-2 rounded-lg bg-surface-2 p-2.5">
          <p className="font-semibold text-ink">봇에게 아무 말이나 보낸 뒤 새로고침하면 채팅 ID가 여기 나와요.</p>
          {s.chats.length ? (
            <ul className="mt-1">
              {s.chats.map((c) => (
                <li key={c.id}>
                  {c.name} — <code className="rounded bg-surface px-1 font-mono">{c.id}</code>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-muted">아직 받은 메시지가 없어요.</p>
          )}
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => void load()} className="hsk-btn ghost px-3 py-1.5 text-[12.5px]">
          새로고침
        </button>
        <button type="button" disabled={!s.ready} onClick={() => void test()} className="hsk-btn px-3 py-1.5 text-[12.5px]">
          시험 메시지 보내기
        </button>
        {msg && <span className="text-bodytx">{msg}</span>}
      </div>
    </section>
  );
}
