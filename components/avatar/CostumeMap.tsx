"use client";

import { useEffect, useMemo, useState } from "react";
import { Lock } from "lucide-react";
import { CHINA_PROVINCES, CHINA_VIEWBOX } from "./china-map-data";
import { ALL_REGIONS_BONUS, ALL_REGIONS_ID, COSTUME_REGIONS, regionReward, type CostumeRegion } from "@/lib/costume-regions";
import { COSTUME_NOTE } from "./ChineseAvatar";
import { publishAvatar, type AvatarState } from "./use-avatar";

// 의상 지도 — 도시·지역 의상 세트를 모을수록 중국 지도의 그 지역이 진하게 채워지고,
// 세트를 다 모으면 보석 보상을 받는다. 모든 지역을 채우면 '중국 일주' 보너스.

// 붙어 있는 도시 이름이 겹치지 않게 자리 조정(기본: 점 위 가운데)
const LABEL: Record<string, { dx: number; dy: number; a: "start" | "middle" | "end" }> = {
  beijing: { dx: -5, dy: 0, a: "end" },
  tianjin: { dx: 5, dy: 3, a: "start" },
  qingdao: { dx: 5, dy: 2, a: "start" },
  shanghai: { dx: 5, dy: 3, a: "start" },
  suzhou: { dx: -5, dy: -1, a: "end" },
  hangzhou: { dx: 0, dy: 9, a: "middle" },
  guangzhou: { dx: -5, dy: -2, a: "end" },
  hongkong: { dx: 5, dy: 2, a: "start" },
  macau: { dx: -1, dy: 9, a: "middle" },
};

export default function CostumeMap({ state }: { state: AvatarState }) {
  const [claimed, setClaimed] = useState<Set<string> | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/avatar/regions", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { claimed: [] }))
      .then((j: { claimed: string[] }) => setClaimed(new Set(j.claimed)))
      .catch(() => setClaimed(new Set()));
  }, []);

  const byCode = useMemo(() => new Map(state.items.map((i) => [i.code, i])), [state.items]);
  const prog = useMemo(
    () =>
      new Map(
        COSTUME_REGIONS.map((r) => {
          const have = r.items.filter((c) => byCode.get(c)?.owned).length;
          return [r.id, { have, total: r.items.length, done: have === r.items.length }];
        }),
      ),
    [byCode],
  );
  const regionOfProvince = useMemo(() => {
    const m = new Map<string, CostumeRegion>();
    COSTUME_REGIONS.forEach((r) => r.provinces.forEach((p) => m.set(p, r)));
    return m;
  }, []);

  const doneCount = COSTUME_REGIONS.filter((r) => prog.get(r.id)!.done).length;
  const allDone = doneCount === COSTUME_REGIONS.length;
  const region = COSTUME_REGIONS.find((r) => r.id === sel) ?? null;

  const claim = async (id: string) => {
    setBusy(true);
    setMsg(null);
    try {
      const r = await fetch("/api/avatar/regions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ region: id }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error ?? "보상을 받지 못했어요.");
      setClaimed((c) => new Set([...(c ?? []), id]));
      publishAvatar({ ...state, coins: j.activityCoins });
      setMsg(`💎 ${j.coins} 받았어요!`);
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const fillOf = (pid: string) => {
    const r = regionOfProvince.get(pid);
    if (!r) return { fill: "#e9e4da", opacity: 1 };
    const p = prog.get(r.id)!;
    if (p.done) return { fill: "#cf4335", opacity: 0.9 };
    return { fill: "#cf4335", opacity: 0.1 + (p.have / p.total) * 0.55 };
  };

  return (
    <section className="hsk-card p-4" aria-labelledby="costume-map-title">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="costume-map-title" className="text-[14px] font-bold text-ink">
          🗺️ 의상 지도 <span className="ml-1 text-[12.5px] font-semibold text-seal">{doneCount}/{COSTUME_REGIONS.length} 지역 완성</span>
        </h2>
        <p className="text-[11.5px] text-muted">지역 의상을 모을수록 지도가 진해져요. 다 모으면 보석!</p>
      </div>

      <div className="relative mt-2">
        <svg viewBox={CHINA_VIEWBOX} className="w-full" role="img" aria-label="중국 지도 — 지역별 의상 수집 현황">
          {CHINA_PROVINCES.map((p) => {
            const r = regionOfProvince.get(p.id);
            const f = fillOf(p.id);
            return (
              <path
                key={p.id}
                d={p.d}
                fill={f.fill}
                fillOpacity={f.opacity}
                stroke="#ffffff"
                strokeWidth={0.7}
                strokeLinejoin="round"
                onClick={r ? () => setSel(r.id) : undefined}
                className={r ? "cursor-pointer" : undefined}
              >
                <title>{p.name}</title>
              </path>
            );
          })}
          {/* 선택한 지역 테두리 */}
          {region &&
            CHINA_PROVINCES.filter((p) => region.provinces.includes(p.id)).map((p) => (
              <path key={`sel-${p.id}`} d={p.d} fill="none" stroke="#1b201e" strokeWidth={1.4} pointerEvents="none" />
            ))}
          {COSTUME_REGIONS.map((r) => {
            const p = prog.get(r.id)!;
            const on = sel === r.id;
            return (
              <g key={r.id} onClick={() => setSel(r.id)} className="cursor-pointer" role="button" aria-label={`${r.name} ${p.have}/${p.total}`}>
                <circle cx={r.pin[0]} cy={r.pin[1]} r={on ? 4.2 : 3.2} fill={p.done ? "#f2c230" : "#ffffff"} stroke={p.done ? "#a8841a" : "#cf4335"} strokeWidth={1.1} />
                {p.done && (
                  <path d={`M${r.pin[0] - 1.6} ${r.pin[1]} l1.2 1.3 l2.2 -2.6`} fill="none" stroke="#7a5a10" strokeWidth={0.9} strokeLinecap="round" />
                )}
                <text
                  x={r.pin[0] + (LABEL[r.id]?.dx ?? 0)}
                  y={r.pin[1] + (LABEL[r.id]?.dy ?? -5)}
                  textAnchor={LABEL[r.id]?.a ?? "middle"}
                  fontSize="6.4"
                  fontWeight={700}
                  fill="#1b201e"
                  stroke="#ffffff"
                  strokeWidth={1.8}
                  paintOrder="stroke"
                  pointerEvents="none"
                >
                  {r.name.replace(/\(.*\)/, "").replace("·광둥", "")}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {region ? (
        <div className="mt-2 rounded-xl2 border border-hairline bg-surface p-3" aria-live="polite">
          <div className="flex flex-wrap items-center gap-2">
            <p className="min-w-0 flex-1 text-[14px] font-bold text-ink">
              {region.name} <span lang="zh" className="font-cn text-[12.5px] text-bodytx">{region.name_zh}</span>
              <span className="ml-2 text-[12.5px] text-seal">
                {prog.get(region.id)!.have}/{prog.get(region.id)!.total}
              </span>
            </p>
            {prog.get(region.id)!.done ? (
              claimed?.has(region.id) ? (
                <span className="rounded-full bg-gold/25 px-2.5 py-1 text-[12px] font-bold text-gold-dark">완성 · 보상 받음</span>
              ) : (
                <button type="button" disabled={busy || !claimed} onClick={() => void claim(region.id)} className="hsk-btn disabled:opacity-50">
                  완성 보상 💎{regionReward(region)} 받기
                </button>
              )
            ) : (
              <span className="text-[12px] text-muted">다 모으면 💎{regionReward(region)}</span>
            )}
          </div>
          <ul className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {region.items.map((c) => {
              const it = byCode.get(c);
              return (
                <li
                  key={c}
                  title={COSTUME_NOTE[c]}
                  className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-[12.5px] ${it?.owned ? "border-seal/40 bg-surface-2 text-ink" : "border-dashed border-line2 text-muted"}`}
                >
                  <span className={it?.owned ? "" : "opacity-40 grayscale"} aria-hidden>
                    {it?.icon ?? "❔"}
                  </span>
                  <span className="min-w-0 truncate">{it?.name_ko ?? c}</span>
                  {!it?.owned && <Lock size={11} className="ml-auto shrink-0" aria-label="아직 없음" />}
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <p className="mt-2 text-[12px] text-bodytx">지도에서 지역을 눌러 어떤 의상이 있는지 확인해 보세요.</p>
      )}

      {allDone && (
        <div className="mt-2 flex flex-wrap items-center gap-2 rounded-xl2 bg-gold/15 p-3">
          <p className="min-w-0 flex-1 text-[13px] font-bold text-ink">🎉 중국 일주 완성! 모든 지역의 의상을 모았어요.</p>
          {claimed?.has(ALL_REGIONS_ID) ? (
            <span className="text-[12px] font-bold text-gold-dark">보너스 받음</span>
          ) : (
            <button type="button" disabled={busy || !claimed} onClick={() => void claim(ALL_REGIONS_ID)} className="hsk-btn disabled:opacity-50">
              보너스 💎{ALL_REGIONS_BONUS} 받기
            </button>
          )}
        </div>
      )}
      {msg && <p className="mt-1.5 text-[12.5px] font-semibold text-seal">{msg}</p>}
    </section>
  );
}
