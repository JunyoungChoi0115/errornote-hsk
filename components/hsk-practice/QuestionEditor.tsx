"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { loadHskData, resetQuestionCache } from "@/lib/hsk-practice/data";
import { isOpenUi } from "@/lib/hsk-practice/answer";
import type { Question } from "@/lib/hsk-practice/types";
import { Rich } from "./ui";

// 운영자: 신고로 들어온 문제의 정답·허용 답·해설을 고쳐 올린다 — 저장하면 모든 학생에게 바로 반영되고,
// 이미 제출된 풀이는 서버가 다시 채점한다. '원래대로'는 고친 내용을 지운다.

export default function QuestionEditor({ qid, onClose, onSaved }: { qid: string; onClose?: () => void; onSaved?: () => void }) {
  const [q, setQ] = useState<Question | null | undefined>(undefined);
  const [answer, setAnswer] = useState("");
  const [a, setA] = useState(0);
  const [accText, setAccText] = useState("");
  const [expl, setExpl] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    let alive = true;
    resetQuestionCache(); // 최신 고침까지 반영된 문제를 보려고 새로 받는다
    void loadHskData("questions")
      .then((bank) => {
        if (!alive) return;
        const hit = Object.values(bank).flat().find((x) => x.id === qid) ?? null;
        setQ(hit);
        if (hit) {
          setAnswer(hit.o[hit.a] ?? "");
          setA(hit.a);
          setAccText((hit.acc ?? []).join("\n"));
          setExpl(hit.e ?? "");
        }
      })
      .catch(() => alive && setQ(null));
    return () => {
      alive = false;
    };
  }, [qid]);

  if (q === undefined) return <p className="text-[12.5px] text-muted">문제를 불러오는 중…</p>;
  if (q === null) return <p className="text-[12.5px] text-seal">문항 {qid} 을(를) 찾지 못했어요. ID를 확인해 주세요.</p>;
  const open = isOpenUi(q);

  const call = async (method: "POST" | "DELETE") => {
    setBusy(true);
    setMsg(null);
    try {
      const r =
        method === "POST"
          ? await fetch("/api/hsk-practice/question-edits", {
              method,
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ qid, answer, a, e: expl, acc: open ? accText.split("\n").map((s) => s.trim()).filter(Boolean) : undefined }),
            })
          : await fetch(`/api/hsk-practice/question-edits?qid=${encodeURIComponent(qid)}`, { method });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "저장하지 못했어요.");
      resetQuestionCache();
      setMsg({
        ok: true,
        text:
          method === "POST"
            ? `고쳐 올렸어요. 학생 화면은 새로 열 때부터 바뀌고, 이미 제출된 풀이 ${j.regraded ?? 0}건은 다시 채점했어요.`
            : `원래 문제로 되돌렸어요. 제출된 풀이 ${j.regraded ?? 0}건을 다시 채점했어요.`,
      });
      onSaved?.();
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2.5 rounded-xl2 border border-seal/40 bg-surface-2 p-3 text-[13px]">
      <p className="text-[12px] font-bold text-muted">문항 {q.id}</p>
      <Rich html={q.q} className="font-cn-sans text-ink" />
      {open ? (
        <>
          <label className="block text-[12.5px] font-bold text-ink">
            정답(대표 답)
            <input value={answer} onChange={(e) => setAnswer(e.target.value.slice(0, 100))} lang="zh" className="mt-1 w-full rounded-lg border border-line2 bg-surface p-2 font-cn-sans text-[14px] font-normal text-ink" />
          </label>
          <label className="block text-[12.5px] font-bold text-ink">
            이 답도 정답으로 인정 <span className="font-normal text-muted">(한 줄에 하나 · 지우면 그 답은 오답)</span>
            <textarea value={accText} onChange={(e) => setAccText(e.target.value)} rows={3} lang="zh" className="mt-1 w-full rounded-lg border border-line2 bg-surface p-2 font-cn-sans text-[14px] font-normal text-ink" />
          </label>
        </>
      ) : (
        <fieldset className="space-y-1">
          <legend className="text-[12.5px] font-bold text-ink">정답 번호</legend>
          {q.o.map((o, i) => (
            <label key={i} className="flex items-start gap-2 text-ink">
              <input type="radio" name={`ans-${q.id}`} checked={a === i} onChange={() => setA(i)} className="mt-1" />
              <span lang="zh" className="font-cn-sans">{o.replace(/<[^>]+>/g, "")}</span>
            </label>
          ))}
        </fieldset>
      )}
      <label className="block text-[12.5px] font-bold text-ink">
        해설
        <textarea value={expl} onChange={(e) => setExpl(e.target.value.slice(0, 1000))} rows={3} className="mt-1 w-full rounded-lg border border-line2 bg-surface p-2 text-[13px] font-normal text-ink" />
      </label>
      {msg && <p className={msg.ok ? "text-[12.5px] text-jade" : "text-[12.5px] text-seal"}>{msg.text}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => void call("POST")} disabled={busy} className="hsk-btn inline-flex items-center gap-1 px-3 py-1.5 text-[12.5px]">
          {busy && <Loader2 size={13} className="animate-spin" aria-hidden />}고쳐 올리기
        </button>
        <button type="button" onClick={() => void call("DELETE")} disabled={busy} className="hsk-btn ghost px-3 py-1.5 text-[12.5px]">
          원래대로
        </button>
        {onClose && (
          <button type="button" onClick={onClose} className="hsk-btn ghost px-3 py-1.5 text-[12.5px]">
            닫기
          </button>
        )}
      </div>
    </div>
  );
}
