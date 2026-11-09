"use client";

import { useCallback, useEffect, useState } from "react";
import { X } from "lucide-react";
import { useHskProgress } from "@/lib/hsk-practice/use-progress";
import { friendStatsOf, todayStr, DAY } from "@/lib/hsk-practice/progress";
import { LoadState, Notice, PageHead } from "./ui";

// 친구와 비교 — 닉네임과 최소 학습 통계만 공개하고, 친구 코드로 서로 연결해 이번 주 학습량을 비교.

interface Row {
  user_id: string;
  code: string;
  nickname: string;
  stat_date: string;
  streak: number;
  today_learn: number;
  today_quiz: number;
  week_learn: number;
  week_quiz: number;
  week_correct: number;
  learned: number;
}

export default function FriendsClient() {
  const { progress, update, flush } = useHskProgress();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [me, setMe] = useState<string | null>(null);
  const [nick, setNick] = useState("");
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const r = await fetch("/api/hsk-practice/friends", { cache: "no-store" });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      setMsg({ ok: false, text: j.error || "불러오지 못했어요." });
      setRows([]);
      return;
    }
    setMe(j.me);
    setRows(j.rows);
  }, []);

  useEffect(() => {
    if (progress?.settings.friendOn) void load();
    else if (progress) setRows([]);
  }, [progress?.settings.friendOn, load]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!progress) return <LoadState />;

  const post = async (body: object) => {
    setBusy(true);
    setMsg(null);
    try {
      const r = await fetch("/api/hsk-practice/friends", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "처리하지 못했어요.");
      return j;
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
      return null;
    } finally {
      setBusy(false);
    }
  };

  if (!progress.settings.friendOn) {
    return (
      <div>
        <PageHead eyebrow="朋友 · 친구 비교" title="친구와 학습량 비교" sub="닉네임과 학습 횟수만 공개돼요. 이메일·자세한 진도는 공유되지 않아요." />
        <form
          className="hsk-card accent space-y-3 p-4"
          onSubmit={async (e) => {
            e.preventDefault();
            const n = nick.trim();
            if (!n) return setMsg({ ok: false, text: "닉네임을 입력해 주세요." });
            update((p) => {
              p.settings.friendOn = true;
              p.settings.nick = n.slice(0, 20);
            });
            await flush();
            await load();
          }}
        >
          <label htmlFor="friend-nick" className="block text-[13px] font-semibold text-ink">
            친구에게 보일 닉네임
          </label>
          <input
            id="friend-nick"
            value={nick}
            maxLength={20}
            onChange={(e) => setNick(e.target.value)}
            className="w-full rounded-xl border border-line2 bg-surface px-3 py-2.5 text-ink outline-none focus:border-focus"
            placeholder="예: 준영"
          />
          <button type="submit" className="hsk-btn w-full">
            친구 비교 시작하기
          </button>
          {msg && <p className={`text-[12.5px] ${msg.ok ? "text-jade" : "text-seal"}`}>{msg.text}</p>}
        </form>
      </div>
    );
  }

  if (!rows) return <LoadState />;

  // 순위: 이번 주 학습+문제 합계
  const today = todayStr();
  const mineRow = rows.find((r) => r.user_id === me);
  const mine: Row = { ...(mineRow ?? { user_id: me ?? "", code: "…", nickname: progress.settings.nick ?? "" }), ...friendStatsOf(progress) } as Row;
  const people = [mine, ...rows.filter((r) => r.user_id !== me)]
    .map((r) => {
      const dd = Math.max(0, Math.round((new Date(`${today}T00:00:00`).getTime() - new Date(`${r.stat_date}T00:00:00`).getTime()) / DAY));
      const fresh = dd === 0;
      return {
        r,
        dd,
        me: r.user_id === me,
        streak: dd > 1 ? 0 : r.streak,
        today: fresh ? r.today_learn + r.today_quiz : 0,
        score: (r.week_learn || 0) + (r.week_quiz || 0),
      };
    })
    .sort((a, b) => b.score - a.score || b.streak - a.streak);
  const max = Math.max(1, ...people.map((p) => p.score));

  return (
    <div className="space-y-4">
      <PageHead eyebrow="朋友 · 친구 비교" title="이번 주 학습 순위" sub="7일 동안의 단어 학습 + 푼 문제 수로 순위를 매겨요." />
      {msg && <Notice>{msg.text}</Notice>}
      <section className="rounded-xl3 border border-hairline bg-surface p-4">
        <p className="text-[13px] text-bodytx">
          내 친구 코드{" "}
          <b className="ml-1 font-mono text-[18px] tracking-widest text-seal">{mineRow?.code ?? "…"}</b>
        </p>
        <form
          className="mt-3 flex gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            const j = await post({ action: "add", code: code.trim() });
            if (j) {
              setMsg({ ok: true, text: `${j.nickname} 님과 친구가 됐어요.` });
              setCode("");
              void load();
            }
          }}
        >
          <label htmlFor="friend-code" className="sr-only">
            친구 코드
          </label>
          <input
            id="friend-code"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            maxLength={6}
            placeholder="친구 코드 6자리"
            className="min-w-0 flex-1 rounded-xl border border-line2 bg-surface px-3 py-2 font-mono tracking-widest text-ink outline-none focus:border-focus"
          />
          <button type="submit" disabled={busy || code.trim().length !== 6} className="hsk-btn px-4 py-2 text-[14px]">
            추가
          </button>
        </form>
      </section>

      <ol className="space-y-2">
        {people.map((p, i) => {
          const acc = p.r.week_quiz ? Math.round(((p.r.week_correct || 0) / p.r.week_quiz) * 100) : null;
          return (
            <li key={p.r.user_id} className={`rounded-xl2 border p-3 ${p.me ? "border-seal bg-seal-soft/40" : "border-hairline bg-surface"}`}>
              <div className="flex items-center gap-2">
                <span className={`flex h-6 w-6 items-center justify-center rounded-full text-[12px] font-bold ${i === 0 ? "bg-gold text-raise" : "bg-surface-2 text-bodytx"}`}>
                  {i + 1}
                </span>
                <b className="text-ink">{p.r.nickname || "-"}</b>
                {p.me && <span className="rounded bg-seal px-1.5 text-[10.5px] font-bold text-seal-ink">나</span>}
                <span className="ml-auto text-[12.5px] font-semibold text-gold">🔥 {p.streak}일</span>
                {!p.me && (
                  <button
                    type="button"
                    aria-label={`${p.r.nickname} 친구 삭제`}
                    onClick={async () => {
                      if (await post({ action: "remove", id: p.r.user_id })) void load();
                    }}
                    className="rounded p-0.5 text-muted hover:text-seal"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2">
                <i className="block h-full rounded-full bg-seal" style={{ width: `${Math.round((p.score / max) * 100)}%` }} />
              </div>
              <p className="mt-1.5 flex flex-wrap gap-x-3 text-[12px] text-bodytx">
                <span>7일 학습 <b className="text-ink">{p.r.week_learn || 0}</b></span>
                <span>
                  7일 문제 <b className="text-ink">{p.r.week_quiz || 0}</b>
                  {acc != null && ` (정답률 ${acc}%)`}
                </span>
                <span>오늘 <b className="text-ink">{p.today}</b></span>
                <span>학습 단어 <b className="text-ink">{p.r.learned || 0}</b></span>
              </p>
              {!p.me && <p className="mt-0.5 text-[11px] text-muted">{p.dd === 0 ? "오늘 학습" : p.dd === 1 ? "어제 마지막 동기화" : `${p.dd}일 전 마지막 동기화`}</p>}
            </li>
          );
        })}
      </ol>
      {people.length === 1 && <p className="text-center text-[12.5px] text-bodytx">아직 친구가 없어요. 내 친구 코드를 친구에게 알려주세요.</p>}

      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          if (await post({ action: "leave" })) {
            update((p) => {
              p.settings.friendOn = false;
            });
            setRows([]);
          }
        }}
        className="w-full rounded-xl border border-line2 py-2.5 text-[13px] font-semibold text-bodytx hover:text-seal"
      >
        친구 비교 끄기 (내 통계·친구 연결 삭제)
      </button>
    </div>
  );
}
