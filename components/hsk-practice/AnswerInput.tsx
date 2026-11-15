"use client";

import { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import { isRight } from "@/lib/hsk-practice/answer";
import type { QuizItem } from "@/lib/hsk-practice/types";

// 보기를 고르지 않는 유형의 답 입력 — 직접 쓰기(type) · 낱말 배열(arrange).
// value 는 학생 답 문자열(배열은 조각을 이어 붙인 문장). reveal 이면 정오와 정답을 보여 준다.

export default function AnswerInput({
  item,
  value,
  onChange,
  disabled,
  reveal,
}: {
  item: QuizItem;
  value: string | undefined;
  onChange: (v: string) => void;
  disabled?: boolean;
  reveal?: boolean;
}) {
  const ok = reveal ? isRight(item, value) : null;
  const right = item.o[item.a];

  if (item.ui === "arrange") return <Arrange item={item} value={value} onChange={onChange} disabled={disabled} ok={ok} right={right} />;

  return (
    <div className="space-y-1.5">
      <input
        type="text"
        lang="zh"
        value={value ?? ""}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value.slice(0, 60))}
        placeholder="여기에 중국어로 쓰세요"
        aria-label="답 쓰기"
        autoComplete="off"
        className={`w-full rounded-xl2 border px-3 py-2.5 font-cn-sans text-[16px] text-ink ${
          ok === true ? "border-jade bg-jade-soft" : ok === false ? "border-seal bg-seal-soft" : "border-line2 bg-surface"
        }`}
      />
      {reveal && ok === false && (
        <p className="text-[13px] text-ink">
          정답 <b lang="zh" className="font-cn-sans text-jade">{right}</b>
        </p>
      )}
    </div>
  );
}

function Arrange({
  item,
  value,
  onChange,
  disabled,
  ok,
  right,
}: {
  item: QuizItem;
  value: string | undefined;
  onChange: (v: string) => void;
  disabled?: boolean;
  ok: boolean | null;
  right: string;
}) {
  const tk = item.tk ?? [];
  const [seq, setSeq] = useState<number[]>([]);
  // 바깥에서 답이 지워지면(다시 풀기) 배열도 비운다
  useEffect(() => {
    if (!value) setSeq([]);
  }, [value]);
  const push = (n: number[]) => {
    setSeq(n);
    onChange(n.map((k) => tk[k]).join(""));
  };
  return (
    <div className="space-y-2">
      <div
        className={`flex min-h-[48px] flex-wrap items-center gap-1.5 rounded-xl2 border border-dashed p-2 ${
          ok === true ? "border-jade bg-jade-soft" : ok === false ? "border-seal bg-seal-soft" : "border-line2 bg-surface-2"
        }`}
        aria-label="배열한 문장"
      >
        {seq.length === 0 && <span className="px-1 text-[12.5px] text-muted">아래 낱말을 순서대로 눌러 문장을 만드세요</span>}
        {seq.map((k, i) => (
          <button
            key={`${k}-${i}`}
            type="button"
            disabled={disabled}
            onClick={() => push(seq.filter((_, j) => j !== i))}
            className="rounded-lg border border-seal/40 bg-surface px-2.5 py-1 font-cn-sans text-[15px] text-ink"
          >
            {tk[k]}
          </button>
        ))}
        {seq.length > 0 && !disabled && (
          <button type="button" onClick={() => push([])} className="ml-auto inline-flex items-center gap-0.5 text-[11.5px] text-muted" aria-label="처음부터">
            <RotateCcw size={12} aria-hidden /> 처음부터
          </button>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {tk.map((t, k) =>
          seq.includes(k) ? (
            <span key={k} className="rounded-lg border border-transparent px-2.5 py-1 font-cn-sans text-[15px] text-transparent" aria-hidden>
              {t}
            </span>
          ) : (
            <button
              key={k}
              type="button"
              disabled={disabled}
              onClick={() => push([...seq, k])}
              className="rounded-lg border border-line2 bg-raise px-2.5 py-1 font-cn-sans text-[15px] text-ink hover:border-focus"
            >
              {t}
            </button>
          ),
        )}
      </div>
      {ok === false && (
        <p className="text-[13px] text-ink">
          정답 <b lang="zh" className="font-cn-sans text-jade">{right}</b>
        </p>
      )}
    </div>
  );
}
