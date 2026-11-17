"use client";

// 작문 검토 화면 — 검토자(교수님·친구)는 규칙 점검이 찾은 '의심' 카드를 확정·수정·삭제하고
// 놓친 오류를 추가한 뒤 총평을 남긴다. 요청한 학생은 같은 화면에서 검토 결과를 본다.
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Link } from "@/i18n/routing";
import { REVIEW_SUBTYPES, type ReviewCard, type ReviewDetail } from "@/lib/writing-review";

type Action = "keep" | "delete" | "edit";
type Decision = { action: Action; error_span: string; error_subtype: string; correction: string; explanation: string };
type Added = { key: number; error_span: string; error_subtype: string; correction: string; explanation: string };

const field = "w-full rounded-lg border border-line2 bg-surface px-2.5 py-1.5 text-[13.5px] text-ink";

/** 원문에서 카드 범위를 앞에서부터 찾아 겹치지 않게 칠한다 */
function marks(draft: string, items: { key: string; span: string; tone: string }[]) {
  const ranges: { start: number; end: number; key: string; tone: string }[] = [];
  for (const it of items) {
    if (!it.span) continue;
    let from = 0;
    let at = draft.indexOf(it.span, from);
    while (at >= 0 && ranges.some((r) => at < r.end && at + it.span.length > r.start)) {
      from = at + 1;
      at = draft.indexOf(it.span, from);
    }
    if (at >= 0) ranges.push({ start: at, end: at + it.span.length, key: it.key, tone: it.tone });
  }
  ranges.sort((a, b) => a.start - b.start);
  const out: { text: string; key?: string; tone?: string }[] = [];
  let cur = 0;
  for (const r of ranges) {
    if (r.start > cur) out.push({ text: draft.slice(cur, r.start) });
    out.push({ text: draft.slice(r.start, r.end), key: r.key, tone: r.tone });
    cur = r.end;
  }
  if (cur < draft.length) out.push({ text: draft.slice(cur) });
  return out;
}

const TONE: Record<string, string> = {
  suspect: "bg-gold/25 underline decoration-gold decoration-2 decoration-dashed underline-offset-4",
  confirm: "bg-seal-soft underline decoration-seal decoration-2 underline-offset-4",
  added: "bg-jade-soft underline decoration-jade decoration-2 underline-offset-4",
  deleted: "text-muted line-through",
};

export default function ReviewClient({ id }: { id: string }) {
  const [rv, setRv] = useState<ReviewDetail | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [dec, setDec] = useState<Record<string, Decision>>({});
  const [added, setAdded] = useState<Added[]>([]);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [focus, setFocus] = useState<string | null>(null);
  const [sel, setSel] = useState("");
  const draftRef = useRef<HTMLDivElement>(null);
  const keyRef = useRef(1);

  const load = async () => {
    try {
      const r = await fetch(`/api/writing-reviews/${id}`, { cache: "no-store" });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "불러오지 못했어요.");
      const d = j.review as ReviewDetail;
      setRv(d);
      setDec(
        Object.fromEntries(
          d.cards.map((c) => [
            c.id,
            { action: "keep" as Action, error_span: c.error_span, error_subtype: c.error_subtype ?? "", correction: c.correction ?? "", explanation: c.explanation ?? "" },
          ]),
        ),
      );
      setComment(d.review_comment ?? "");
    } catch (e) {
      setErr((e as Error).message);
    }
  };
  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const editing = rv?.viewer === "reviewer" && rv.status === "requested";

  // 원문에서 드래그한 글자 → '오류로 추가'
  useEffect(() => {
    if (!editing) return;
    const onSel = () => {
      const s = window.getSelection();
      const t = s && draftRef.current && s.anchorNode && draftRef.current.contains(s.anchorNode) ? s.toString().trim() : "";
      setSel(t.slice(0, 200));
    };
    document.addEventListener("selectionchange", onSel);
    return () => document.removeEventListener("selectionchange", onSel);
  }, [editing]);

  const segs = useMemo(() => {
    if (!rv) return [];
    const items = [
      ...rv.cards.map((c) => {
        const d = dec[c.id];
        const tone = !editing ? "confirm" : d?.action === "delete" ? "deleted" : c.suspected && d?.action === "keep" ? "suspect" : "confirm";
        return { key: c.id, span: editing ? d?.error_span ?? c.error_span : c.error_span, tone };
      }),
      ...added.map((a) => ({ key: `a${a.key}`, span: a.error_span, tone: "added" })),
    ];
    return marks(rv.draft, items);
  }, [rv, dec, added, editing]);

  const addFromSel = () => {
    if (!sel) return;
    const k = keyRef.current++;
    setAdded((l) => [...l, { key: k, error_span: sel, error_subtype: REVIEW_SUBTYPES[0].label, correction: "", explanation: "" }]);
    setFocus(`a${k}`);
    window.getSelection()?.removeAllRanges();
    setSel("");
  };

  const submit = async () => {
    if (!rv) return;
    const bad = added.find((a) => !a.error_span.trim());
    if (bad) {
      setErr("추가한 오류에 '틀린 부분'을 적어 주세요.");
      return;
    }
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch(`/api/writing-reviews/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cards: rv.cards.map((c) => {
            const d = dec[c.id];
            const changed =
              d.error_span !== c.error_span ||
              d.error_subtype !== (c.error_subtype ?? "") ||
              d.correction !== (c.correction ?? "") ||
              d.explanation !== (c.explanation ?? "");
            return { ...d, id: c.id, action: d.action === "delete" ? "delete" : changed ? "edit" : "keep" };
          }),
          added: added.map(({ key: _k, ...a }) => a),
          comment,
        }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "저장하지 못했어요.");
      setDone(`검토를 마쳤어요. 확정된 오류 ${j.cards}개가 학생의 오류 카드에 남고, 학생에게 알림이 갔어요.`);
      setAdded([]);
      await load();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (err && !rv) return <p className="p-8 text-center text-sm text-seal">{err}</p>;
  if (!rv) return <p className="p-8 text-center text-sm text-muted">불러오는 중…</p>;

  const kept = rv.cards.filter((c) => dec[c.id]?.action !== "delete").length + added.length;
  const statusChip =
    rv.status === "reviewed" ? (
      <span className="rounded-full bg-jade px-2.5 py-0.5 text-[11.5px] font-bold text-white">검토 완료</span>
    ) : (
      <span className="rounded-full bg-gold px-2.5 py-0.5 text-[11.5px] font-bold text-ink">검토 대기</span>
    );

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="hsk-glass sticky top-0 z-10 flex items-center gap-2 border-b border-hairline px-4 py-2.5">
        <Link
          href="/writing-review"
          aria-label="검토 목록으로"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted hover:bg-ivory hover:text-ink"
        >
          <ArrowLeft size={18} aria-hidden />
        </Link>
        <h1 className="text-sm font-bold text-ink">
          {rv.viewer === "reviewer" ? `${rv.studentName}의 작문 검토` : `${rv.reviewerName}${rv.reviewer_kind === "professor" ? " 교수님" : ""}의 검토`}
        </h1>
        {statusChip}
      </header>

      <div className="mx-auto grid w-full max-w-6xl flex-1 gap-4 p-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        {/* 원문 */}
        <section className="rounded-xl3 border border-hairline bg-surface p-4 shadow-hsk">
          <p className="text-[12px] text-muted">
            {rv.className ? `${rv.className} · ` : ""}
            {rv.chapter ? `${rv.chapter}과 · ` : "자유 작문 · "}
            {rv.created_at.slice(0, 10)} 요청
          </p>
          {rv.request_note && <p className="mt-2 rounded-lg bg-ivory px-3 py-2 text-[13px] text-bodytx">💬 {rv.request_note}</p>}
          <div ref={draftRef} lang="zh" className="mt-3 whitespace-pre-wrap font-cn text-[19px] leading-[2.1] text-ink">
            {segs.map((s, i) =>
              s.key ? (
                <button
                  key={i}
                  type="button"
                  onClick={() => setFocus(s.key!)}
                  className={`rounded-sm px-0.5 ${TONE[s.tone ?? "confirm"]} ${focus === s.key ? "ring-2 ring-seal/60" : ""}`}
                >
                  {s.text}
                </button>
              ) : (
                <span key={i}>{s.text}</span>
              ),
            )}
          </div>
          {editing && (
            <div className="mt-4 rounded-xl2 border border-dashed border-line2 p-3 text-[12.5px] text-bodytx">
              {sel ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span>
                    선택: <b lang="zh" className="font-cn text-ink">{sel}</b>
                  </span>
                  <button type="button" onClick={addFromSel} className="hsk-btn px-3 py-1.5 text-[13px]">
                    ＋ 오류로 추가
                  </button>
                </div>
              ) : (
                <p>놓친 오류가 있으면 원문에서 그 부분을 드래그(휴대폰은 길게 눌러 선택)한 뒤 ‘오류로 추가’를 누르세요.</p>
              )}
            </div>
          )}
          <div className="mt-3 flex flex-wrap gap-3 text-[11.5px] text-muted">
            {editing && <span><span className={`px-1 ${TONE.suspect}`}>가</span> 규칙 점검 의심</span>}
            <span><span className={`px-1 ${TONE.confirm}`}>가</span> {editing ? "확정" : "오류"}</span>
            {editing && <span><span className={`px-1 ${TONE.added}`}>가</span> 새로 추가</span>}
            {editing && <span><span className={`px-1 ${TONE.deleted}`}>가</span> 삭제(오탐)</span>}
          </div>
        </section>

        {/* 카드 · 총평 */}
        <section className="space-y-3">
          {rv.status === "reviewed" && (
            <div className="rounded-xl3 border-2 border-jade/40 bg-surface p-4 shadow-hsk">
              <p className="text-[13px] font-bold text-jade">
                ✅ {rv.reviewerName}
                {rv.reviewer_kind === "professor" ? " 교수님" : ""} 검토 · {rv.reviewed_at?.slice(0, 10)}
              </p>
              {rv.review_comment ? (
                <p className="mt-1.5 whitespace-pre-line text-[14px] leading-relaxed text-ink">{rv.review_comment}</p>
              ) : (
                <p className="mt-1.5 text-[13px] text-muted">총평은 없어요.</p>
              )}
              <p className="mt-2 text-[12px] text-muted">확정된 오류 {rv.cards.length}개는 내 오류 카드·오류 도감에 남아요.</p>
            </div>
          )}
          {done && <p className="rounded-lg bg-jade/10 px-3 py-2 text-[13px] font-semibold text-jade">{done}</p>}

          <p className="text-[13px] font-bold text-ink">
            오류 카드 {editing ? `${kept}개 남김` : `${rv.cards.length}개`}
          </p>
          {!rv.cards.length && !added.length && (
            <p className="rounded-xl2 border border-hairline bg-surface p-4 text-[13px] text-muted">
              {editing ? "규칙 점검에서 걸린 곳이 없어요. 놓친 오류가 있으면 원문에서 골라 추가해 주세요." : "오류가 없어요. 잘했어요!"}
            </p>
          )}

          {rv.cards.map((c) => (
            <CardBox
              key={c.id}
              c={c}
              d={dec[c.id]}
              editing={!!editing}
              focused={focus === c.id}
              onFocus={() => setFocus(c.id)}
              onChange={(patch) => setDec((m) => ({ ...m, [c.id]: { ...m[c.id], ...patch } }))}
            />
          ))}

          {added.map((a) => (
            <div key={a.key} className={`rounded-xl2 border-2 bg-surface p-3 ${focus === `a${a.key}` ? "border-jade" : "border-jade/40"}`}>
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-jade px-2 py-0.5 text-[11px] font-bold text-white">새로 추가</span>
                <button type="button" className="text-[12px] text-muted hover:text-seal" onClick={() => setAdded((l) => l.filter((x) => x.key !== a.key))}>
                  빼기
                </button>
              </div>
              <EditFields
                v={a}
                onChange={(patch) => setAdded((l) => l.map((x) => (x.key === a.key ? { ...x, ...patch } : x)))}
              />
            </div>
          ))}

          {editing && (
            <div className="space-y-2 rounded-xl3 border border-hairline bg-surface p-4 shadow-hsk">
              <label className="block text-[13px] font-bold text-ink" htmlFor="rv-comment">
                총평
              </label>
              <textarea
                id="rv-comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={4}
                maxLength={2000}
                placeholder="잘한 점, 다음에 신경 쓸 점을 짧게 적어 주세요."
                className={field}
              />
              {err && <p className="text-[12.5px] text-seal">{err}</p>}
              <button type="button" disabled={busy} onClick={() => void submit()} className="hsk-btn w-full py-2.5 text-[14px] disabled:opacity-50">
                {busy ? "저장 중…" : `검토 완료 · 오류 ${kept}개 확정`}
              </button>
              <p className="text-[11.5px] text-muted">삭제한 카드는 학생 기록에서 지워지고, 남긴 카드에는 ‘{rv.reviewer_kind === "professor" ? "교수" : "동료"} 확인’ 표시가 붙어요.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function EditFields({
  v,
  onChange,
}: {
  v: { error_span: string; error_subtype: string; correction: string; explanation: string };
  onChange: (p: Partial<Decision>) => void;
}) {
  const known = REVIEW_SUBTYPES.some((s) => s.label === v.error_subtype);
  return (
    <div className="mt-2 grid gap-2">
      <label className="text-[11.5px] text-muted">
        틀린 부분
        <input lang="zh" value={v.error_span} onChange={(e) => onChange({ error_span: e.target.value })} className={`${field} font-cn`} />
      </label>
      <label className="text-[11.5px] text-muted">
        오류 유형
        <select
          value={known ? v.error_subtype : "__keep"}
          onChange={(e) => e.target.value !== "__keep" && onChange({ error_subtype: e.target.value })}
          className={field}
        >
          {!known && <option value="__keep">{v.error_subtype || "(없음)"}</option>}
          {REVIEW_SUBTYPES.map((s) => (
            <option key={s.label} value={s.label}>
              {s.label}
            </option>
          ))}
        </select>
      </label>
      <label className="text-[11.5px] text-muted">
        바르게 고치면
        <input lang="zh" value={v.correction} onChange={(e) => onChange({ correction: e.target.value })} className={`${field} font-cn`} />
      </label>
      <label className="text-[11.5px] text-muted">
        설명
        <textarea value={v.explanation} onChange={(e) => onChange({ explanation: e.target.value })} rows={2} className={field} />
      </label>
    </div>
  );
}

function CardBox({
  c,
  d,
  editing,
  focused,
  onFocus,
  onChange,
}: {
  c: ReviewCard;
  d: Decision;
  editing: boolean;
  focused: boolean;
  onFocus: () => void;
  onChange: (p: Partial<Decision>) => void;
}) {
  const del = d?.action === "delete";
  const [open, setOpen] = useState(false);
  return (
    <div
      onClick={onFocus}
      className={`rounded-xl2 border bg-surface p-3 ${focused ? "border-seal ring-2 ring-seal/30" : "border-hairline"} ${del ? "opacity-60" : ""}`}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        {c.suspected && editing ? (
          <span className="rounded-full bg-gold px-2 py-0.5 text-[11px] font-bold text-ink">의심</span>
        ) : c.reviewedBy ? (
          <span className="rounded-full bg-jade-soft px-2 py-0.5 text-[11px] font-bold text-jade">{c.reviewedBy}</span>
        ) : null}
        <span className="text-[12px] font-semibold text-bodytx">{d?.error_subtype || c.error_subtype}</span>
        {c.hsk_level ? <span className="text-[11px] text-muted">HSK {c.hsk_level}</span> : null}
      </div>
      <p lang="zh" className={`mt-1 font-cn text-[16px] ${del ? "line-through" : "text-seal"}`}>
        {d?.error_span ?? c.error_span}
      </p>
      {!open && (
        <>
          {(d?.correction ?? c.correction) && (
            <p lang="zh" className="mt-0.5 font-cn text-[14px] text-jade">
              → {d?.correction ?? c.correction}
            </p>
          )}
          {(d?.explanation ?? c.explanation) && <p className="mt-1 text-[12.5px] leading-relaxed text-bodytx">{d?.explanation ?? c.explanation}</p>}
        </>
      )}
      {editing && (
        <>
          {open && <EditFields v={d} onChange={onChange} />}
          <div className="mt-2 flex flex-wrap gap-1.5">
            <button type="button" className="hsk-chip" aria-pressed={d.action !== "delete"} onClick={() => onChange({ action: "keep" })}>
              ✓ 맞아요(확정)
            </button>
            <button type="button" className="hsk-chip" aria-pressed={open} onClick={() => setOpen((v) => !v)}>
              ✎ 고치기
            </button>
            <button type="button" className="hsk-chip" aria-pressed={del} onClick={() => onChange({ action: del ? "keep" : "delete" })}>
              ✕ 오류 아님(삭제)
            </button>
          </div>
        </>
      )}
    </div>
  );
}
