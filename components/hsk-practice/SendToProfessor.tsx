"use client";

import { useEffect, useState } from "react";
import { Send } from "lucide-react";
import { refreshSubmitStatus } from "./SubmitStatus";

// 문제 탭 풀이 결과(결과지)를 교수님께 보내기 — 받을 교수님 고르기(내 수업 반 교수님 또는 교수자로 등록된 다른 교수님)
// → 서버가 다시 채점해 저장하고 교수님께 알림.

export interface SendAnswer {
  id: string;
  chosen: string | null;
}

export default function SendToProfessor({ title, answers }: { title: string; answers: SendAnswer[] }) {
  const [open, setOpen] = useState(false);
  const [classes, setClasses] = useState<{ id: string; name: string; professor: string }[] | null>(null);
  const [profs, setProfs] = useState<{ id: string; name: string }[]>([]);
  // 받는 곳: "c:<반 id>" 또는 "p:<교수 id>"
  const [to, setTo] = useState("");
  const [name, setName] = useState(title);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!open || classes) return;
    void (async () => {
      const r = await fetch("/api/hsk-practice/reports", { cache: "no-store" });
      const j = await r.json().catch(() => ({}));
      const ok = r.ok && j.role === "student";
      const list: { id: string; name: string; professor: string }[] = ok ? j.classes ?? [] : [];
      const others: { id: string; name: string }[] = ok ? j.professors ?? [] : [];
      setClasses(list);
      setProfs(others);
      if (list.length) setTo(`c:${list[0].id}`);
      else if (others.length) setTo(`p:${others[0].id}`);
    })();
  }, [open, classes]);

  const send = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const r = await fetch("/api/hsk-practice/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(to.startsWith("c:") ? { classId: to.slice(2) } : { professorId: to.slice(2) }),
          title: name,
          answers,
        }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "보내지 못했어요.");
      setSent(true);
      refreshSubmitStatus();
      setMsg({ ok: true, text: `보냈어요 (${j.score}/${j.total}). 교수님 알림함에 바로 도착했고, 교수님은 결과지(PDF)와 유형별 분석을 볼 수 있어요.` });
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const sendable = answers.length > 0;

  return (
    <>
      <button
        type="button"
        disabled={!sendable || sent}
        onClick={() => setOpen(true)}
        className="hsk-btn ghost inline-flex w-full items-center justify-center gap-2 disabled:opacity-50"
      >
        <Send size={16} aria-hidden /> {sent ? "교수님께 보냈어요" : "교수님께 보내기"}
      </button>

      {open && (
        <div className="hsk-no-print fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => !busy && setOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="send-prof-title"
            className="w-full max-w-sm rounded-xl3 border border-hairline bg-surface p-5 shadow-hsk"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="send-prof-title" className="text-base font-bold text-ink">
              교수님께 풀이 보내기
            </h2>
            <p className="mt-1 text-[12.5px] leading-relaxed text-bodytx">
              {answers.length}문항 결과지(고른 답·정오·유형별 정답률)가 고른 교수님께 바로 전달돼요.
            </p>

            {!classes ? (
              <p className="mt-4 text-[13px] text-muted">교수님 목록을 불러오는 중…</p>
            ) : !classes.length && !profs.length ? (
              <p className="mt-4 rounded-lg bg-surface-2 p-3 text-[13px] text-bodytx">
                보낼 수 있는 교수님이 아직 없어요. 설정 화면에서 교수님께 받은 초대코드를 먼저 입력해 주세요.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                <div>
                  <label htmlFor="sp-class" className="mb-1 block text-[12px] font-semibold text-muted">
                    받을 교수님
                  </label>
                  <select
                    id="sp-class"
                    value={to}
                    onChange={(e) => setTo(e.target.value)}
                    disabled={sent}
                    className="w-full rounded-lg border border-line2 bg-surface px-3 py-2 text-[14px] text-ink"
                  >
                    {classes.length > 0 && (
                      <optgroup label="내 수업">
                        {classes.map((c) => (
                          <option key={c.id} value={`c:${c.id}`}>
                            {c.professor} 교수님 · {c.name}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    {profs.length > 0 && (
                      <optgroup label="다른 교수님">
                        {profs.map((p) => (
                          <option key={p.id} value={`p:${p.id}`}>
                            {p.name} 교수님
                          </option>
                        ))}
                      </optgroup>
                    )}
                  </select>
                  {to.startsWith("p:") && (
                    <p className="mt-1 text-[11.5px] text-muted">수업 반을 거치지 않고 이 교수님 알림함으로 바로 가요.</p>
                  )}
                </div>
                <div>
                  <label htmlFor="sp-title" className="mb-1 block text-[12px] font-semibold text-muted">
                    제목
                  </label>
                  <input
                    id="sp-title"
                    value={name}
                    maxLength={100}
                    disabled={sent}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-lg border border-line2 bg-surface px-3 py-2 text-[14px] text-ink"
                  />
                </div>
              </div>
            )}

            {msg && <p className={`mt-3 text-[12.5px] ${msg.ok ? "text-jade" : "text-seal"}`}>{msg.text}</p>}

            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                disabled={busy}
                className="rounded-xl2 border border-line2 bg-raise py-2.5 text-[14px] font-semibold text-bodytx"
              >
                {sent ? "닫기" : "취소"}
              </button>
              <button
                type="button"
                onClick={() => void send()}
                disabled={busy || sent || !to}
                className="hsk-btn py-2.5 text-[14px] disabled:opacity-40"
              >
                {busy ? "보내는 중…" : "보내기"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
