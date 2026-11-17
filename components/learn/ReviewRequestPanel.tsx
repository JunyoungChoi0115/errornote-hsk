"use client";

// 작문 화면 오른쪽 아래 — 무료 모드에선 AI 과외 채팅 대신, 점검한 글을 교수님·같은 반 친구에게 검토 요청한다.
import { useEffect, useState } from "react";
import { Link } from "@/i18n/routing";

type Reviewer = { id: string; name: string; kind: "professor" | "peer" };
type Mine = { id: string; reviewerName: string; reviewer_kind: string; status: string; created_at: string; preview: string };

export default function ReviewRequestPanel({ sessionId }: { sessionId: string | null }) {
  const [reviewers, setReviewers] = useState<Reviewer[] | null>(null);
  const [mine, setMine] = useState<Mine[]>([]);
  const [to, setTo] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string; id?: string } | null>(null);

  useEffect(() => {
    let alive = true;
    setMsg(null);
    fetch(`/api/writing-reviews${sessionId ? `?sessionId=${sessionId}` : ""}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        if (!alive) return;
        setMine((j.mine ?? []).slice(0, 5));
        if (j.reviewers) {
          setReviewers(j.reviewers);
          setTo(j.reviewers[0]?.id ?? "");
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [sessionId]);

  const send = async () => {
    if (!sessionId || !to) return;
    setBusy(true);
    setMsg(null);
    try {
      const r = await fetch("/api/writing-reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, reviewerId: to, note }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "요청하지 못했어요.");
      const who = reviewers?.find((x) => x.id === to);
      setMsg({ ok: true, id: j.id, text: j.already ? "이미 요청해 둔 검토가 있어요." : `${who?.name ?? ""}${who?.kind === "professor" ? " 교수님" : ""}께 검토를 요청했어요. 검토가 끝나면 알림이 와요.` });
      setNote("");
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const profs = reviewers?.filter((r) => r.kind === "professor") ?? [];
  const peers = reviewers?.filter((r) => r.kind === "peer") ?? [];

  return (
    <div className="flex h-full w-full flex-col overflow-auto p-4">
      <h2 className="text-sm font-bold text-ink">👩‍🏫 교수님·친구에게 검토 요청</h2>
      <p className="mt-1 text-[12.5px] leading-relaxed text-bodytx">
        지금은 규칙으로 <b>의심 가는 곳</b>만 찾아요. 검토자가 맞는 건 확정하고, 틀린 표시는 지우고, 놓친 오류는 더해 줘요.
      </p>

      {!sessionId ? (
        <p className="mt-4 rounded-xl2 bg-ivory p-3 text-[13px] text-bodytx">먼저 왼쪽에서 글을 쓰고 ‘오류 찾기’로 점검하면 검토를 요청할 수 있어요.</p>
      ) : !reviewers ? (
        <p className="mt-4 text-[13px] text-muted">검토자 목록을 불러오는 중…</p>
      ) : !reviewers.length ? (
        <p className="mt-4 text-[13px] text-muted">같은 반 교수님이나 친구가 없어요.</p>
      ) : (
        <div className="mt-4 space-y-2">
          <label className="block text-[12px] font-semibold text-muted" htmlFor="rv-to">
            검토자
          </label>
          <select id="rv-to" value={to} onChange={(e) => setTo(e.target.value)} className="w-full rounded-lg border border-line2 bg-surface px-3 py-2 text-[14px] text-ink">
            {profs.length > 0 && (
              <optgroup label="교수님">
                {profs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} 교수님
                  </option>
                ))}
              </optgroup>
            )}
            {peers.length > 0 && (
              <optgroup label="같은 반 친구">
                {peers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={300}
            placeholder="한마디(선택) — 예: 把자문이 맞는지 봐 주세요"
            aria-label="검토자에게 한마디"
            className="w-full rounded-lg border border-line2 bg-surface px-3 py-2 text-[13.5px] text-ink"
          />
          <button type="button" disabled={busy || !to} onClick={() => void send()} className="hsk-btn w-full py-2.5 text-[14px] disabled:opacity-50">
            {busy ? "요청 중…" : "검토 요청 보내기"}
          </button>
        </div>
      )}
      {msg && <p className={`mt-2 text-[12.5px] ${msg.ok ? "text-jade" : "text-seal"}`}>{msg.text}</p>}

      <div className="mt-5 border-t border-hairline pt-3">
        <div className="flex items-center justify-between">
          <p className="text-[12.5px] font-bold text-ink">내 검토 요청</p>
          <Link href="/writing-review" className="text-[12px] font-semibold text-seal">
            전체 보기 →
          </Link>
        </div>
        {!mine.length && <p className="mt-1 text-[12px] text-muted">아직 없어요.</p>}
        <ul className="mt-1.5 space-y-1.5">
          {mine.map((m) => (
            <li key={m.id}>
              <Link href={`/writing-review/${m.id}`} className="flex items-center gap-2 text-[12.5px] text-bodytx hover:text-ink">
                <span className={`flex-none rounded-full px-2 py-0.5 text-[10.5px] font-bold ${m.status === "reviewed" ? "bg-jade text-white" : "bg-gold text-ink"}`}>
                  {m.status === "reviewed" ? "완료" : "대기"}
                </span>
                <span className="truncate">
                  {m.reviewerName}
                  {m.reviewer_kind === "professor" ? " 교수님" : ""} · <span lang="zh" className="font-cn">{m.preview}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
