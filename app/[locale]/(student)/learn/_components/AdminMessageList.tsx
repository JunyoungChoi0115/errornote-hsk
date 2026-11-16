"use client";

import { useState } from "react";

type Msg = { id: string; title: string; body: string; link_url: string | null; created_at: string };

export default function AdminMessageList({ items }: { items: Msg[] }) {
  const [list, setList] = useState(items);
  const done = (id: string) => {
    setList((l) => l.filter((x) => x.id !== id));
    void fetch("/api/notifications/inbox/read", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
  };
  if (!list.length) return null;
  return (
    <div className="space-y-2">
      {list.map((m) => (
        <section key={m.id} aria-label="운영자 쪽지" className="rounded-xl3 border-2 border-gold/60 bg-surface p-4 shadow-hsk">
          <p className="text-[13px] font-extrabold text-ink">{m.title}</p>
          <p className="mt-1 whitespace-pre-line text-[13.5px] leading-relaxed text-bodytx">{m.body}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {m.link_url && (
              <a
                href={m.link_url}
                onClick={() => done(m.id)}
                className="hsk-btn px-4 py-2 text-[13px]"
              >
                바로 가기
              </a>
            )}
            <button type="button" onClick={() => done(m.id)} className="hsk-btn ghost px-4 py-2 text-[13px]">
              확인했어요
            </button>
          </div>
          <p className="mt-2 text-[11px] text-muted">{m.created_at.slice(0, 16).replace("T", " ")} · 지난 쪽지는 🔔 알림함에서 다시 볼 수 있어요.</p>
        </section>
      ))}
    </div>
  );
}
