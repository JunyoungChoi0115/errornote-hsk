"use client";

import { useEffect, useState } from "react";

// 운영자 화면 — 기능마다 '모두에게 공개 / 운영자만'을 정한다. 숨긴 기능은 메뉴에서 빠지고 주소로 들어오면 '준비 중'이 뜬다.
type Row = { audience: "student" | "professor"; key: string; label: string; routes: string[]; state: "ready" | "wip"; note: string | null; visibility: "on" | "admin"; custom: boolean };

export default function FeatureFlagsPanel() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/features", { cache: "no-store" })
      .then(async (r) => (r.ok ? r.json() : Promise.reject((await r.json().catch(() => ({}))).error ?? "불러오지 못했어요")))
      .then((j: { features: Row[] }) => setRows(j.features))
      .catch((e) => setErr(String(e)));
  }, []);

  if (err) return null; // 운영자가 아니면 아무것도 안 보인다
  if (!rows) return <p className="text-[13px] text-muted">기능 목록 불러오는 중…</p>;

  const set = async (key: string, body: { visibility?: "on" | "admin"; reset?: boolean }) => {
    setBusy(key);
    try {
      const r = await fetch("/api/admin/features", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key, ...body }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setRows((rs) => rs!.map((x) => (x.key === key ? { ...x, visibility: j.visibility, custom: !body.reset } : x)));
    } catch (e) {
      alert((e as Error).message || "저장하지 못했어요");
    } finally {
      setBusy(null);
    }
  };

  const group = (aud: Row["audience"], state: Row["state"], title: string, desc: string) => {
    const list = rows.filter((r) => r.audience === aud && r.state === state);
    if (!list.length) return null;
    return (
      <div className="space-y-2">
        <div>
          <h3 className="text-[14px] font-extrabold text-ink">
            {title} <span className="text-[12px] font-semibold text-muted">{list.length}개</span>
          </h3>
          <p className="text-[12px] text-muted">{desc}</p>
        </div>
        <ul className="divide-y divide-hairline rounded-xl2 border border-hairline bg-surface">
          {list.map((r) => (
            <li key={r.key} className="flex flex-wrap items-center gap-2 px-3 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] font-bold text-ink">
                  {r.label}
                  {r.routes.length > 0 && <span className="ml-1.5 font-mono text-[11px] font-normal text-muted">{r.routes.join(" ")}</span>}
                </p>
                {r.note && <p className="text-[12px] text-bodytx">{r.note}</p>}
              </div>
              <div className="flex shrink-0 items-center gap-1" role="group" aria-label={`${r.label} 공개 설정`}>
                {(["on", "admin"] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    disabled={busy === r.key}
                    aria-pressed={r.visibility === v}
                    onClick={() => r.visibility !== v && void set(r.key, { visibility: v })}
                    className={`rounded-full px-2.5 py-1 text-[12px] font-bold ${r.visibility === v ? (v === "on" ? "bg-jade text-white" : "bg-ink text-surface") : "border border-line2 text-bodytx"}`}
                  >
                    {v === "on" ? "모두 공개" : "🔒 운영자만"}
                  </button>
                ))}
                {r.custom && (
                  <button type="button" disabled={busy === r.key} onClick={() => void set(r.key, { reset: true })} className="px-1 text-[11px] text-muted underline">
                    기본값
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>
    );
  };

  return (
    <section className="hsk-card space-y-4 p-4" aria-labelledby="ff-title">
      <div>
        <h2 id="ff-title" className="text-[16px] font-extrabold text-ink">
          기능 공개 관리
        </h2>
        <p className="text-[12.5px] text-bodytx">
          &apos;운영자만&apos;으로 두면 학생 메뉴에서 빠지고, 주소로 들어와도 &apos;준비 중&apos; 화면이 떠요. 운영자는 계속 볼 수 있어서 고치면서 확인할 수 있어요.
        </p>
      </div>
      <h3 className="border-t border-hairline pt-3 text-[13px] font-extrabold uppercase tracking-wide text-seal">🎓 학생 화면</h3>
      {group("student", "ready", "✅ 완전히 동작", "지금 무료로 문제없이 쓸 수 있는 기능")}
      {group("student", "wip", "🛠️ 미비·보수 필요", "AI 키가 필요하거나, 데이터가 쌓이지 않거나, 다른 기능과 겹치는 기능 — 기본은 숨김")}
      <h3 className="border-t border-hairline pt-3 text-[13px] font-extrabold uppercase tracking-wide text-seal">👩‍🏫 교수자 화면</h3>
      {group("professor", "ready", "✅ 완전히 동작", "지금 문제없이 쓸 수 있는 기능")}
      {group("professor", "wip", "🛠️ 미비·보수 필요", "기본은 숨김 — 운영자 보기 코드를 넣은 브라우저에서만 보여요")}
    </section>
  );
}
