"use client";

import { useEffect, useRef, useState } from "react";
import { Trash2 } from "lucide-react";
import { useRouter } from "@/i18n/routing";

// 반 삭제 — 팝업 하단에 매번 새로 뽑은 4자리 숫자를 보여 주고, 그대로 입력해야만 삭제 버튼이 켜진다(실수 방지).

const newCode = () => String(Math.floor(Math.random() * 10000)).padStart(4, "0");

export default function DeleteClassButton({
  classId,
  name,
  studentCount,
  redirectTo,
}: {
  classId: string;
  name: string;
  studentCount: number;
  /** 삭제 후 이동할 경로(없으면 현재 화면 새로고침) */
  redirectTo?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("0000");
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const show = () => {
    setCode(newCode());
    setInput("");
    setErr(null);
    setOpen(true);
  };
  const close = () => {
    if (!busy) setOpen(false);
  };

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const remove = async () => {
    if (input !== code) return;
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch(`/api/professor/classes/${classId}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: true }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "삭제하지 못했어요.");
      setOpen(false);
      if (redirectTo) router.push(redirectTo);
      router.refresh();
    } catch (e) {
      setErr((e as Error).message);
      setCode(newCode()); // 실패하면 코드도 새로
      setInput("");
    } finally {
      setBusy(false);
    }
  };

  const ok = input === code;

  return (
    <>
      <button
        type="button"
        onClick={show}
        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-muted hover:bg-seal-soft hover:text-seal"
      >
        <Trash2 size={13} aria-hidden /> 반 삭제
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={close}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="del-class-title"
            className="w-full max-w-sm rounded-xl3 border border-hairline bg-surface p-5 shadow-hsk"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="del-class-title" className="text-base font-bold text-ink">
              &lsquo;{name}&rsquo; 반을 삭제할까요?
            </h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-[13px] leading-relaxed text-bodytx">
              <li>수강생 {studentCount}명의 등록이 풀려요 (학생 계정은 그대로 남아요).</li>
              <li>이 반의 글쓰기 과제·HSK 문제 과제와 제출 기록, 반 안에서 쓴 글이 함께 지워져요.</li>
              <li>
                <b className="text-seal">되돌릴 수 없어요.</b>
              </li>
            </ul>

            <div className="mt-4 rounded-xl2 bg-surface-2 p-3 text-center">
              <p className="text-[12px] text-muted">삭제하려면 아래 숫자 4자리를 그대로 입력하세요</p>
              <p className="mt-1 select-none font-mono text-3xl font-bold tracking-[0.4em] text-seal" aria-live="polite">
                {code}
              </p>
              <label htmlFor="del-class-code" className="sr-only">
                확인 코드 4자리
              </label>
              <input
                ref={inputRef}
                id="del-class-code"
                inputMode="numeric"
                autoComplete="off"
                maxLength={4}
                value={input}
                onChange={(e) => setInput(e.target.value.replace(/\D/g, "").slice(0, 4))}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && ok) void remove();
                }}
                className="mt-2 w-32 rounded-lg border border-line2 bg-surface px-3 py-2 text-center font-mono text-xl tracking-[0.3em] text-ink outline-none focus:border-seal"
                placeholder="____"
              />
            </div>
            {err && <p className="mt-2 text-[12.5px] text-seal">{err}</p>}

            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={close}
                disabled={busy}
                className="rounded-xl2 border border-line2 bg-raise py-2.5 text-[14px] font-semibold text-bodytx hover:text-ink"
              >
                취소
              </button>
              <button
                type="button"
                onClick={() => void remove()}
                disabled={!ok || busy}
                className="rounded-xl2 bg-seal py-2.5 text-[14px] font-bold text-white disabled:opacity-40"
              >
                {busy ? "삭제하는 중…" : "삭제"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
