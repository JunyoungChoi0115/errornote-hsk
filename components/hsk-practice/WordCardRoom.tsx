"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Plus, Sparkles, Volume2, X } from "lucide-react";
import { Link } from "@/i18n/routing";
import { loadHskData } from "@/lib/hsk-practice/data";
import { speak, ttsSupported } from "@/lib/hsk-practice/tts";
import { useWordbook } from "@/lib/hsk-practice/use-progress";
import { CARD_PULL_COST, type CardKind, type OwnedCard } from "@/lib/hsk-practice/word-cards";
import type { IdiomItem, TrendItem } from "@/lib/hsk-practice/types";

// 단어 카드 뽑기 + 도감 — 보석 20개로 한 장. 신조어(일반)·성어(희귀).
// 카드를 누르면 뜻·예문·발음을 보고, 단어장에 담거나 바로 연습(热词 연습 / 성어 뜻 맞히기)한다.

interface Detail {
  h: string;
  p: string;
  k: string;
  note?: string;
  ex: { z: string; p: string; k: string }[];
}

const KIND_LABEL: Record<CardKind, { name: string; rarity: string; tone: string }> = {
  trend: { name: "신조어", rarity: "일반", tone: "border-jade/50 bg-jade/10" },
  idiom: { name: "성어", rarity: "희귀", tone: "border-gold/60 bg-gold/15" },
};

function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

export default function WordCardRoom() {
  const wordbook = useWordbook();
  const [cards, setCards] = useState<OwnedCard[] | null>(null);
  const [coins, setCoins] = useState(0);
  const [total, setTotal] = useState({ trend: 0, idiom: 0 });
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [reveal, setReveal] = useState<{ card: OwnedCard; isNew: boolean } | null>(null);
  const [tab, setTab] = useState<CardKind>("trend");
  const [open, setOpen] = useState<OwnedCard | null>(null);
  const [trend, setTrend] = useState<TrendItem[]>([]);
  const [idiom, setIdiom] = useState<IdiomItem[]>([]);

  useEffect(() => {
    fetch("/api/word-cards", { cache: "no-store" })
      .then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || "카드를 불러오지 못했어요");
        setCards(j.cards);
        setCoins(j.coins);
        setTotal(j.total);
      })
      .catch((e: Error) => {
        setErr(e.message);
        setCards([]);
      });
    void loadHskData("trend").then(setTrend).catch(() => {});
    void loadHskData("idiom").then(setIdiom).catch(() => {});
  }, []);

  const detailOf = useMemo(() => {
    const map = new Map<string, Detail>();
    trend.forEach((t) => {
      const ex = t.d?.length ? t.d.map((l) => ({ z: l.z, p: l.p, k: l.k })) : t.ex ? [t.ex] : [];
      if (!map.has(t.h)) map.set(t.h, { h: t.h, p: t.p, k: t.k, note: t.note, ex });
    });
    idiom.forEach((t) => {
      if (!map.has(t.h)) map.set(t.h, { h: t.h, p: t.p, k: t.k, note: t.note, ex: t.ex ?? [] });
    });
    return map;
  }, [trend, idiom]);

  const pull = async () => {
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch("/api/word-cards", { method: "POST" });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "뽑지 못했어요");
      setCoins(j.balance);
      setReveal({ card: j.card, isNew: j.isNew });
      setCards((cs) => [j.card as OwnedCard, ...(cs ?? []).filter((c) => c.key !== j.card.key)]);
      setTab(j.card.kind);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const mine = (cards ?? []).filter((c) => c.kind === tab);
  const ownedCount = { trend: (cards ?? []).filter((c) => c.kind === "trend").length, idiom: (cards ?? []).filter((c) => c.kind === "idiom").length };

  return (
    <div className="space-y-4">
      <header>
        <p className="hsk-eyebrow">보석 쓰기 · 단어 카드</p>
        <h1 className="mt-1 font-serif text-2xl text-ink">단어 카드 도감</h1>
        <p className="mt-1 text-[13px] text-bodytx">
          오늘의 목표로 모은 보석으로 신조어·성어 카드를 뽑아요. 아직 없는 카드가 먼저 나오고, 카드를 누르면 바로 공부할 수 있어요.
        </p>
      </header>

      <section className="hsk-card accent p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[13px] text-bodytx">
              내 보석 <b className="text-[18px] text-ink">💎 {coins}</b>
            </p>
            <p className="mt-0.5 text-[12px] text-muted">
              신조어 {ownedCount.trend}/{total.trend} · 성어 {ownedCount.idiom}/{total.idiom} · 성어(희귀) 확률 20%
            </p>
          </div>
          <button type="button" onClick={pull} disabled={busy || coins < CARD_PULL_COST || cards === null} className="hsk-btn shrink-0 disabled:opacity-50">
            <Sparkles size={15} aria-hidden className="mr-1 inline" />
            {busy ? "뽑는 중…" : `한 장 뽑기 💎${CARD_PULL_COST}`}
          </button>
        </div>
        {coins < CARD_PULL_COST && cards !== null && (
          <p className="mt-2 text-[12px] text-muted">
            보석이 모자라요. <Link href="/learn" className="font-semibold text-seal underline">오늘의 목표</Link>를 채우면 하루 최대 💎40을 받아요.
          </p>
        )}
        {err && <p className="mt-2 text-[12.5px] font-semibold text-seal">{err}</p>}
      </section>

      {reveal && (
        <section className={`card-pop rounded-xl2 border-2 p-5 text-center ${KIND_LABEL[reveal.card.kind].tone}`} aria-live="polite">
          <p className="text-[12px] font-bold text-muted">
            {reveal.isNew ? "✨ NEW!" : `이미 가진 카드 ×${reveal.card.count}`} · {KIND_LABEL[reveal.card.kind].rarity} · {KIND_LABEL[reveal.card.kind].name}
          </p>
          <p lang="zh" className="mt-2 font-cn text-[34px] font-bold text-ink">
            {reveal.card.key}
          </p>
          <p className="text-[14px] text-bodytx">{detailOf.get(reveal.card.key)?.p}</p>
          <p className="mt-1 text-[14px] text-ink">{detailOf.get(reveal.card.key)?.k}</p>
          <button type="button" onClick={() => setOpen(reveal.card)} className="hsk-btn mt-3">
            이 카드로 공부하기
          </button>
        </section>
      )}

      <div className="flex gap-1.5" role="tablist">
        {(["trend", "idiom"] as CardKind[]).map((k) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} aria-pressed={tab === k} onClick={() => setTab(k)} className="hsk-chip">
            {KIND_LABEL[k].name} {ownedCount[k]}
          </button>
        ))}
      </div>

      {cards === null ? (
        <p className="text-[13px] text-muted">불러오는 중…</p>
      ) : mine.length === 0 ? (
        <p className="rounded-xl2 border border-dashed border-line2 p-6 text-center text-[13px] text-muted">아직 {KIND_LABEL[tab].name} 카드가 없어요. 한 장 뽑아 보세요!</p>
      ) : (
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {mine.map((c) => {
            const d = detailOf.get(c.key);
            return (
              <li key={c.key}>
                <button
                  type="button"
                  onClick={() => setOpen(c)}
                  className={`block h-full w-full rounded-xl2 border p-3 text-left hover:shadow-hsk ${KIND_LABEL[c.kind].tone}`}
                >
                  <span lang="zh" className="block font-cn text-[19px] font-bold text-ink">
                    {c.key}
                  </span>
                  <span className="block text-[11.5px] text-bodytx">{d?.p}</span>
                  <span className="mt-1 line-clamp-2 block text-[12px] text-muted">{d?.k}</span>
                  {c.count > 1 && <span className="mt-1 inline-block text-[10.5px] font-bold text-muted">×{c.count}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {open && (
        <CardDetail
          card={open}
          detail={detailOf.get(open.key)}
          idiomPool={idiom}
          inWordbook={wordbook.has(open.key)}
          onAdd={(d) => wordbook.add({ h: d.h, p: d.p, k: d.k })}
          onClose={() => setOpen(null)}
        />
      )}
    </div>
  );
}

function CardDetail({
  card,
  detail,
  idiomPool,
  inWordbook,
  onAdd,
  onClose,
}: {
  card: OwnedCard;
  detail?: Detail;
  idiomPool: IdiomItem[];
  inWordbook: boolean;
  onAdd: (d: Detail) => Promise<boolean>;
  onClose: () => void;
}) {
  const [added, setAdded] = useState(false);
  const [pick, setPick] = useState<string | null>(null);
  const quiz = useMemo(() => {
    if (card.kind !== "idiom" || !detail) return null;
    const wrong = shuffle(idiomPool.filter((x) => x.h !== detail.h)).slice(0, 3).map((x) => x.note || x.k);
    return shuffle([detail.note && !detail.note.includes("<") ? detail.note : detail.k, ...wrong]);
  }, [card, detail, idiomPool]);
  const answer = detail ? (detail.note && !detail.note.includes("<") ? detail.note : detail.k) : "";

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/40 p-3 sm:items-center" role="dialog" aria-modal="true" aria-label={`${card.key} 카드`} onClick={onClose}>
      <div className="max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-xl2 bg-surface p-5 shadow-hsk" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between">
          <p className="text-[11.5px] font-bold text-muted">
            {KIND_LABEL[card.kind].rarity} · {KIND_LABEL[card.kind].name} 카드
          </p>
          <button type="button" onClick={onClose} aria-label="닫기" className="text-muted hover:text-ink">
            <X size={18} aria-hidden />
          </button>
        </div>
        <p className="mt-1 flex items-center gap-2">
          <b lang="zh" className="font-cn text-[30px] text-seal">
            {card.key}
          </b>
          {ttsSupported() && (
            <button type="button" onClick={() => speak(card.key)} aria-label="발음 듣기" className="text-bodytx hover:text-seal">
              <Volume2 size={18} aria-hidden />
            </button>
          )}
        </p>
        {!detail ? (
          <p className="text-[13px] text-muted">불러오는 중…</p>
        ) : (
          <>
            <p className="text-[14px] text-bodytx">{detail.p}</p>
            <p className="mt-1 text-[15px] font-semibold text-ink">{detail.k}</p>
            {detail.note && <div className="hsk-article mt-2 text-[13px] leading-relaxed text-bodytx" dangerouslySetInnerHTML={{ __html: detail.note }} />}
            {detail.ex.length > 0 && (
              <ul className="mt-3 space-y-2 rounded-lg bg-surface-2 p-3">
                {detail.ex.slice(0, 3).map((e, i) => (
                  <li key={i}>
                    <p lang="zh" className="font-cn-sans text-[14px] text-ink">
                      {e.z}
                      {ttsSupported() && (
                        <button type="button" onClick={() => speak(e.z)} aria-label="예문 듣기" className="ml-1 align-middle text-muted hover:text-seal">
                          <Volume2 size={13} aria-hidden />
                        </button>
                      )}
                    </p>
                    <p className="text-[12px] text-bodytx">{e.p}</p>
                    <p className="text-[12px] text-muted">{e.k}</p>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={inWordbook || added}
                onClick={async () => setAdded(await onAdd(detail))}
                className="inline-flex items-center gap-1 rounded-lg border border-line2 bg-raise px-3 py-1.5 text-[13px] font-semibold text-ink disabled:text-jade"
              >
                {inWordbook || added ? <Check size={14} aria-hidden /> : <Plus size={14} aria-hidden />}
                {inWordbook || added ? "단어장에 있어요" : "단어장에 담기"}
              </button>
              {card.kind === "trend" && (
                <Link href={`/hotword-practice?h=${encodeURIComponent(card.key)}`} className="hsk-btn">
                  이 단어로 연습하기 →
                </Link>
              )}
            </div>

            {quiz && (
              <section className="mt-4 border-t border-hairline pt-3">
                <p className="hsk-eyebrow">바로 연습 · 이 성어의 뜻은?</p>
                <ul className="mt-2 grid gap-1.5">
                  {quiz.map((q) => {
                    const chosen = pick === q;
                    const show = pick !== null;
                    const right = q === answer;
                    return (
                      <li key={q}>
                        <button
                          type="button"
                          disabled={show}
                          onClick={() => setPick(q)}
                          className={`w-full rounded-lg border px-3 py-2 text-left text-[13px] ${
                            show && right ? "border-jade bg-jade/10 text-ink" : show && chosen ? "border-seal bg-seal/10 text-ink" : "border-line2 bg-raise text-ink hover:border-focus"
                          }`}
                        >
                          {q}
                          {show && right && " ✓"}
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {pick && (
                  <p className="mt-2 text-[13px] font-semibold">
                    {pick === answer ? <span className="text-jade">정답이에요! 예문을 소리 내어 읽어 보세요.</span> : <span className="text-seal">아쉬워요. 초록색이 정답이에요.</span>}
                    <button type="button" onClick={() => setPick(null)} className="ml-2 text-[12px] text-bodytx underline">
                      다시
                    </button>
                  </p>
                )}
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}
