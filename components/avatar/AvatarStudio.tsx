"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Lock, Sparkles } from "lucide-react";
import ChineseAvatar, { COSTUME_NOTE, HAIR_COLORS, HAIRSTYLES, TOPS, type AvatarLooks, type AvatarSlot } from "./ChineseAvatar";
import CostumeMap from "./CostumeMap";
import { publishAvatar, setGender, setHair, setHairColor, setTop, useAvatar, wear, type CostumeItem } from "./use-avatar";

// 아바타 꾸미기 뽑기 — 보석(도장)으로 중국 각 지역·민족의 의상·머리·소품·배경을 뽑아 입힌다.
const SLOT_TABS: { slot: AvatarSlot; label: string }[] = [
  { slot: "outfit", label: "옷" },
  { slot: "hat", label: "머리" },
  { slot: "acc", label: "소품" },
  { slot: "bg", label: "배경" },
];
const RARITY: Record<CostumeItem["rarity"], { label: string; cls: string }> = {
  common: { label: "일반", cls: "bg-surface-2 text-bodytx" },
  rare: { label: "희귀", cls: "bg-blue-soft text-blue-dark" },
  epic: { label: "전설", cls: "bg-gold/25 text-gold-dark" },
};

export default function AvatarStudio({ cost }: { cost: number }) {
  const { state, reload } = useAvatar();
  const [tab, setTab] = useState<AvatarSlot>("outfit");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [got, setGot] = useState<{ item: CostumeItem; dup: boolean } | null>(null);
  const [preview, setPreview] = useState<AvatarLooks | null>(null);
  // 설명을 보여 줄 의상(마우스를 올렸거나 방금 누른 것) — 없으면 지금 입은 것
  const [noteCode, setNoteCode] = useState<string | null>(null);

  const items = useMemo(() => state?.items ?? [], [state]);
  const looks = state?.looks ?? {};
  const shown = preview ?? looks;
  const ownedCount = items.filter((i) => i.owned).length;

  const pull = async () => {
    setBusy(true);
    setErr(null);
    setGot(null);
    try {
      const r = await fetch("/api/gacha", { method: "POST" });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.code === "insufficient" ? `보석이 부족해요 (💎${cost} 필요)` : "뽑기에 실패했어요. 잠시 뒤 다시 해 주세요.");
      const item = items.find((i) => i.code === j.itemCode);
      if (state) publishAvatar({ ...state, coins: j.activityCoins, items: items.map((i) => (i.code === j.itemCode ? { ...i, owned: true } : i)) });
      if (item) {
        setGot({ item: { ...item, owned: true }, dup: j.isDuplicate });
        setTab(item.slot);
        setPreview({ ...looks, [item.slot]: item.code });
      } else void reload();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const put = async (slot: AvatarSlot, code: string | null) => {
    setPreview(null);
    const ok = await wear(slot, code);
    if (!ok) setErr("옷을 바꾸지 못했어요. 다시 해 주세요.");
  };

  if (!state) return <p className="rounded-xl2 bg-surface p-6 text-center text-sm text-muted">아바타를 불러오는 중…</p>;

  const list = items.filter((i) => i.slot === tab);
  const noteItem = items.find((i) => i.code === (noteCode && items.some((x) => x.code === noteCode && x.slot === tab) ? noteCode : looks[tab]));
  const gender = looks.gender === "male" ? "male" : "female";
  const curHair = looks.hair && HAIRSTYLES.some((h) => h.id === looks.hair && h.gender === gender) ? looks.hair : gender === "male" ? "h04" : "h12";

  return (
    <div className="space-y-4">
      <section className="hsk-card accent flex flex-col items-center gap-3 p-4 sm:flex-row sm:items-start">
        <div className="rounded-[26px] border border-hairline bg-surface p-1.5">
          <ChineseAvatar looks={shown} size={170} />
        </div>
        <div className="w-full min-w-0 flex-1 space-y-2">
          <div className="flex items-center gap-1.5" role="group" aria-label="아바타 성별">
            <span className="text-[12px] font-semibold text-muted">아바타</span>
            {(
              [
                ["female", "여성"],
                ["male", "남성"],
              ] as const
            ).map(([g, label]) => (
              <button
                key={g}
                type="button"
                aria-pressed={(looks.gender ?? "female") === g}
                onClick={() => void setGender(g).then((ok) => !ok && setErr("저장하지 못했어요. 다시 해 주세요."))}
                className={`rounded-full px-3 py-1 text-[12.5px] font-bold transition-transform active:scale-95 ${
                  (looks.gender ?? "female") === g ? "bg-seal text-white" : "border border-line2 bg-surface text-bodytx"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="text-[13px] text-bodytx">
            내 보석 <b className="text-[18px] text-ink">💎 {state.coins}</b>
            <span className="ml-2 text-muted">
              의상 {ownedCount}/{items.length}
            </span>
          </p>
          <button type="button" onClick={pull} disabled={busy || state.coins < cost} className="hsk-btn w-full disabled:opacity-50 sm:w-auto">
            <Sparkles size={15} aria-hidden className="mr-1 inline" />
            {busy ? "뽑는 중…" : `의상 뽑기 💎${cost}`}
          </button>
          <p className="text-[12px] text-muted">일반 70% · 희귀 25% · 전설 5%. 이미 가진 의상이 나오면 보석 절반을 돌려드려요.</p>
          {/* 지금 입은 옷·소품 설명 — 휴대폰에선 여기, 넓은 화면에선 화면 오른쪽 빈자리(실제 빈자리를 재서 판단) */}
          <WornNotesPlace items={items} looks={looks} />
          {err &&<p className="text-[12.5px] font-semibold text-seal">{err}</p>}
          {got && (
            <div className="rounded-lg border border-seal/30 bg-surface p-3" aria-live="polite">
              <p className="text-[12px] font-bold text-muted">
                {got.dup ? "이미 가진 의상이에요 (보석 절반 환급)" : "✨ 새 의상!"} · <span className={`rounded px-1.5 ${RARITY[got.item.rarity].cls}`}>{RARITY[got.item.rarity].label}</span>
              </p>
              <p className="mt-1 text-[15px] font-bold text-ink">
                {got.item.icon} {got.item.name_ko} <span lang="zh" className="font-cn text-[13px] text-bodytx">{got.item.name_zh}</span>
              </p>
              <p className="mt-0.5 text-[12.5px] text-bodytx">{COSTUME_NOTE[got.item.code]}</p>
              <div className="mt-2 flex gap-2">
                <button type="button" onClick={() => void put(got.item.slot, got.item.code)} className="hsk-btn">
                  바로 입기
                </button>
                <button type="button" onClick={() => setPreview(null)} className="rounded-lg border border-line2 px-3 text-[13px] text-bodytx">
                  그대로 두기
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      <CostumeMap state={state} />

      <section className="hsk-card p-4" aria-label="머리 꾸미기">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-[14px] font-bold text-ink">머리 모양 · 색</p>
          <p className="text-[11.5px] text-muted">뽑기 없이 언제든 바꿀 수 있어요</p>
        </div>
        <ul className="mt-2 grid grid-cols-4 gap-1.5 sm:grid-cols-6">
          {HAIRSTYLES.filter((h) => h.gender === gender).map((h) => {
            const on = curHair === h.id;
            return (
              <li key={h.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => void setHair(h.id).then((ok) => !ok && setErr("저장하지 못했어요. 다시 해 주세요."))}
                  className={`flex w-full flex-col items-center rounded-lg border p-1 transition-transform active:scale-95 ${on ? "border-seal bg-surface-2" : "border-hairline bg-surface hover:border-seal"}`}
                >
                  <ChineseAvatar looks={{ gender, hair: h.id, hairColor: looks.hairColor, top: looks.top }} size={52} animated={false} title={h.label} />
                  <span className="mt-0.5 text-[10.5px] leading-tight text-bodytx">{h.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <div className="mt-2.5 flex flex-wrap items-center gap-2" role="group" aria-label="머리 색">
          <span className="text-[12px] font-semibold text-muted">색</span>
          {HAIR_COLORS.map((c) => {
            const on = (looks.hairColor ?? "brown") === c.id;
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={on}
                aria-label={c.label}
                title={c.label}
                onClick={() => void setHairColor(c.id).then((ok) => !ok && setErr("저장하지 못했어요. 다시 해 주세요."))}
                className={`h-7 w-7 rounded-full border-2 transition-transform active:scale-90 ${on ? "border-seal" : "border-surface"}`}
                style={{ background: `linear-gradient(135deg, ${c.hi}, ${c.base})` }}
              />
            );
          })}
          <span className="text-[12px] text-bodytx">{(HAIR_COLORS.find((c) => c.id === (looks.hairColor ?? "brown")) ?? HAIR_COLORS[0]).label}</span>
        </div>
      </section>

      <section className="hsk-card p-4" aria-label="기본 옷">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-[14px] font-bold text-ink">기본 옷</p>
          <p className="text-[11.5px] text-muted">{looks.outfit ? "뽑기 의상을 입는 중이에요 — 의상을 벗으면 보여요" : "뽑기 없이 언제든 바꿀 수 있어요"}</p>
        </div>
        <ul className="mt-2 grid grid-cols-4 gap-1.5 sm:grid-cols-6">
          {TOPS.filter((t) => t.gender === "u" || t.gender === (gender === "male" ? "m" : "f")).map((t) => {
            const on = (TOPS.some((x) => x.id === looks.top && x.gender === (gender === "male" ? "m" : "f")) ? looks.top : "t00") === t.id;
            return (
              <li key={t.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => void setTop(t.id === "t00" ? null : t.id).then((ok) => !ok && setErr("저장하지 못했어요. 다시 해 주세요."))}
                  className={`flex w-full flex-col items-center rounded-lg border p-1 transition-transform active:scale-95 ${on ? "border-seal bg-surface-2" : "border-hairline bg-surface hover:border-seal"}`}
                >
                  <ChineseAvatar looks={{ gender, hair: looks.hair, hairColor: looks.hairColor, top: t.id }} size={52} animated={false} title={t.label} />
                  <span className="mt-0.5 text-[10.5px] leading-tight text-bodytx">{t.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="flex gap-1.5" role="tablist" aria-label="꾸미기 자리">
        {SLOT_TABS.map((t) => (
          <button key={t.slot} type="button" role="tab" aria-selected={tab === t.slot} aria-pressed={tab === t.slot} onClick={() => setTab(t.slot)} className="hsk-chip">
            {t.label} {items.filter((i) => i.slot === t.slot && i.owned).length}/{items.filter((i) => i.slot === t.slot).length}
          </button>
        ))}
      </div>

      {/* 의상 설명 — 고른(또는 입은) 의상을 목록 바로 위에 크게 */}
      {noteItem && COSTUME_NOTE[noteItem.code] && (
        <div className="flex items-start gap-3 rounded-xl2 border-2 border-seal/40 border-l-[6px] border-l-seal bg-surface p-3.5 shadow-hsk" aria-live="polite">
          <span className="flex-none overflow-hidden rounded-xl">
            <ChineseAvatar looks={{ gender: looks.gender, hair: looks.hair, hairColor: looks.hairColor, top: looks.top, [tab]: noteItem.code }} size={64} animated={false} title={noteItem.name_ko} />
          </span>
          <div className="min-w-0">
            <p className="text-[15px] font-extrabold leading-snug text-ink">
              {noteItem.name_ko}{" "}
              <span lang="zh" className="font-cn text-[13px] font-semibold text-seal">
                {noteItem.name_zh}
              </span>
            </p>
            <p className="mt-1 text-[14px] leading-relaxed text-ink">{COSTUME_NOTE[noteItem.code]}</p>
            {!noteItem.owned && <p className="mt-1 text-[12px] font-semibold text-muted">🔒 아직 없어요 — 뽑기에서 나와요</p>}
          </div>
        </div>
      )}

      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {looks[tab] && (
          <li>
            <button type="button" onClick={() => void put(tab, null)} className="flex h-full w-full flex-col items-center justify-center rounded-xl2 border border-dashed border-line2 bg-surface p-3 text-[13px] text-bodytx hover:border-seal">
              벗기 / 기본으로
            </button>
          </li>
        )}
        {list.map((it) => {
          const on = looks[tab] === it.code;
          return (
            <li key={it.code} className="group relative">
              <button
                type="button"
                // 잠긴 의상도 마우스·눌러서 설명은 보이게(disabled 면 브라우저가 마우스 올림을 무시한다)
                aria-disabled={!it.owned}
                onClick={() => {
                  setNoteCode(it.code);
                  if (it.owned) void put(tab, on ? null : it.code);
                }}
                onMouseEnter={() => {
                  setNoteCode(it.code);
                  if (it.owned) setPreview({ ...looks, [tab]: it.code });
                }}
                onMouseLeave={() => setPreview(null)}
                className={`flex h-full w-full flex-col items-center gap-1 rounded-xl2 border p-2.5 text-center transition-transform active:scale-95 ${
                  on ? "border-seal bg-surface-2" : it.owned ? "border-hairline bg-surface hover:border-seal" : "border-dashed border-line2 bg-surface-2/60"
                }`}
              >
                <span className={it.owned ? "" : "opacity-35 grayscale"}>
                  <ChineseAvatar looks={{ gender: looks.gender, hair: looks.hair, hairColor: looks.hairColor, top: looks.top, [tab]: it.code }} size={64} animated={false} title={it.name_ko} />
                </span>
                <span className="text-[12.5px] font-semibold text-ink">
                  {!it.owned && <Lock size={11} className="mr-0.5 inline" aria-hidden />}
                  {it.name_ko}
                </span>
                <span lang="zh" className="font-cn text-[11px] text-muted">
                  {it.name_zh}
                </span>
                <span className="flex flex-wrap justify-center gap-1">
                  {COSTUME_NOTE[it.code]?.startsWith("🎬") && <span className="rounded bg-ink/80 px-1.5 text-[10.5px] font-bold text-white">🎬 영화·드라마</span>}
                  <span className={`rounded px-1.5 text-[10.5px] font-bold ${RARITY[it.rarity].cls}`}>{on ? "입는 중" : RARITY[it.rarity].label}</span>
                </span>
              </button>
              {/* 마우스를 올리면 칸 안에 설명이 덮여 나온다 */}
              {COSTUME_NOTE[it.code] && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 flex flex-col justify-center gap-1 overflow-hidden rounded-xl2 border border-seal/50 bg-surface/95 p-2.5 text-left opacity-0 shadow-hsk transition-opacity duration-150 group-hover:opacity-100"
                >
                  <p className="text-[12.5px] font-bold leading-snug text-ink">
                    {!it.owned && "🔒 "}
                    {it.name_ko}
                  </p>
                  <p className="line-clamp-6 text-[11.5px] leading-snug text-bodytx">{COSTUME_NOTE[it.code]}</p>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="text-[11.5px] text-muted">카드에 마우스를 올리면 그 칸에, 누르면 목록 위 상자에 의상 설명이 떠요. 가진 의상을 누르면 입고, 한 번 더 누르면 벗어요. 🎬 표시는 중화권 영화·드라마에서 따온 컬렉션이에요.</p>
    </div>
  );
}

/** 지금 입은 옷·소품 설명 목록 */
function WornNotes({ items, looks }: { items: CostumeItem[]; looks: AvatarLooks }) {
  const worn = SLOT_TABS.map((t) => items.find((i) => i.code === looks[t.slot])).filter((x): x is CostumeItem => !!x);
  return (
    <div className="rounded-xl2 border border-hairline bg-surface p-3" aria-label="입은 옷·소품 설명">
      <p className="text-[12px] font-bold text-muted">👘 지금 입은 옷·소품</p>
      {!worn.length ? (
        <p className="mt-1 text-[12.5px] text-muted">의상을 입으면 여기에 옷·소품 이야기가 나와요.</p>
      ) : (
        <ul className="mt-1.5 space-y-2.5">
          {worn.map((it) => (
            <li key={it.code} className="text-[13.5px] leading-relaxed">
              <b className="text-ink">
                {it.icon} {it.name_ko}
              </b>{" "}
              <span lang="zh" className="font-cn text-[12.5px] text-seal">
                {it.name_zh}
              </span>
              {COSTUME_NOTE[it.code] && <span className="mt-0.5 block text-bodytx">{COSTUME_NOTE[it.code]}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * 입은 옷·소품 설명 자리: 이 카드 오른쪽에 실제로 빈자리가 충분하면(브라우저 확대·창 크기와 무관하게
 * 실제 위치를 재서 판단) 그 빈자리에 고정해 띄우고, 아니면 카드 안에 그대로 보여 준다.
 */
function WornNotesPlace({ items, looks }: { items: CostumeItem[]; looks: AvatarLooks }) {
  const anchor = useRef<HTMLDivElement>(null);
  const [side, setSide] = useState<{ left: number; top: number; width: number } | null>(null);
  useEffect(() => {
    const measure = () => {
      const card = anchor.current?.closest("section") ?? anchor.current;
      if (!card) return;
      const r = card.getBoundingClientRect();
      const room = window.innerWidth - r.right;
      if (room < 220) return setSide(null);
      setSide({ left: r.right + 16, top: Math.max(r.top + window.scrollY, 96), width: Math.min(380, room - 32) });
    };
    measure();
    const t = window.setTimeout(measure, 400);
    window.addEventListener("resize", measure);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("resize", measure);
    };
  }, []);
  return (
    <div ref={anchor}>
      {side ? (
        createPortal(
          <aside
            className="fixed z-40 overflow-auto rounded-xl2 shadow-hsk"
            style={{ left: side.left, top: Math.min(side.top, 140), width: side.width, maxHeight: "calc(100dvh - 10rem)" }}
          >
            <WornNotes items={items} looks={looks} />
          </aside>,
          document.body,
        )
      ) : (
        <WornNotes items={items} looks={looks} />
      )}
    </div>
  );
}
