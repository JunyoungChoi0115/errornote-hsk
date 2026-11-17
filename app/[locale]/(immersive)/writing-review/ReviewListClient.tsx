"use client";

// 작문 검토 목록 — 나에게 온 검토 요청(교수님·친구로서) + 내가 요청한 검토
import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Link } from "@/i18n/routing";

type Mine = { id: string; reviewerName: string; reviewer_kind: string; status: string; created_at: string; reviewed_at: string | null; preview: string };
type ToMe = { id: string; studentName: string; reviewer_kind: string; status: string; created_at: string; request_note: string | null; preview: string };

function Row({ href, top, sub, status }: { href: string; top: string; sub: string; status: string }) {
  return (
    <Link href={href} className="flex items-center gap-3 rounded-xl2 border border-hairline bg-surface p-3 hover:border-seal/50">
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-bold text-ink">{top}</span>
        <span lang="zh" className="block truncate font-cn text-[13px] text-bodytx">{sub}</span>
      </span>
      {status === "reviewed" ? (
        <span className="flex-none rounded-full bg-jade px-2.5 py-0.5 text-[11.5px] font-bold text-white">완료</span>
      ) : (
        <span className="flex-none rounded-full bg-gold px-2.5 py-0.5 text-[11.5px] font-bold text-ink">대기</span>
      )}
    </Link>
  );
}

export default function ReviewListClient() {
  const [data, setData] = useState<{ role?: string; mine: Mine[]; toMe: ToMe[] } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    fetch("/api/writing-reviews", { cache: "no-store" })
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || "불러오지 못했어요.");
        setData(j);
      })
      .catch((e) => setErr((e as Error).message));
  }, []);
  const waiting = data?.toMe.filter((r) => r.status === "requested") ?? [];
  const doneToMe = data?.toMe.filter((r) => r.status !== "requested") ?? [];

  return (
    <div className="min-h-dvh">
      <header className="hsk-glass sticky top-0 z-10 flex items-center gap-2 border-b border-hairline px-4 py-2.5">
        <Link href={data?.role === "professor" ? "/dashboard" : "/learn"} aria-label="홈으로" className="flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-ivory hover:text-ink">
          <ArrowLeft size={18} aria-hidden />
        </Link>
        <h1 className="text-sm font-bold text-ink">✍️ 작문 검토</h1>
      </header>
      <main className="mx-auto max-w-2xl space-y-6 p-4">
        {err && <p className="text-sm text-seal">{err}</p>}
        {!data && !err && <p className="text-sm text-muted">불러오는 중…</p>}
        {data && (
          <>
            <section className="space-y-2">
              <h2 className="text-[15px] font-extrabold text-ink">검토해 줄 글 {waiting.length ? <span className="text-seal">{waiting.length}</span> : null}</h2>
              {!waiting.length && <p className="text-[13px] text-muted">기다리는 검토 요청이 없어요.</p>}
              {waiting.map((r) => (
                <Row key={r.id} href={`/writing-review/${r.id}`} top={`${r.studentName} · ${r.created_at.slice(0, 10)}${r.request_note ? ` · “${r.request_note.slice(0, 30)}”` : ""}`} sub={r.preview} status={r.status} />
              ))}
              {doneToMe.length > 0 && (
                <details className="pt-1">
                  <summary className="cursor-pointer text-[12.5px] text-muted">내가 검토를 마친 글 {doneToMe.length}</summary>
                  <div className="mt-2 space-y-2">
                    {doneToMe.map((r) => (
                      <Row key={r.id} href={`/writing-review/${r.id}`} top={`${r.studentName} · ${r.created_at.slice(0, 10)}`} sub={r.preview} status={r.status} />
                    ))}
                  </div>
                </details>
              )}
            </section>
            <section className="space-y-2">
              <h2 className="text-[15px] font-extrabold text-ink">내가 요청한 검토</h2>
              {!data.mine.length && (
                <p className="text-[13px] text-muted">
                  작문 오류 검사 화면에서 글을 점검한 뒤 ‘검토 요청’을 누르면 여기에 모여요.{" "}
                  <Link href="/learn/0" className="font-semibold text-seal">작문하러 가기 →</Link>
                </p>
              )}
              {data.mine.map((r) => (
                <Row
                  key={r.id}
                  href={`/writing-review/${r.id}`}
                  top={`${r.reviewerName}${r.reviewer_kind === "professor" ? " 교수님" : ""} · ${r.created_at.slice(0, 10)}`}
                  sub={r.preview}
                  status={r.status}
                />
              ))}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
