"use client";

import { useEffect, useMemo, useState, type MouseEvent } from "react";
import { Lock } from "lucide-react";
import { CHINA_PROVINCES, CHINA_VIEWBOX } from "./china-map-data";
import { ALL_REGIONS_BONUS, ALL_REGIONS_ID, COSTUME_REGIONS, regionReward, type CostumeRegion } from "@/lib/costume-regions";
import { COSTUME_NOTE } from "./ChineseAvatar";
import { publishAvatar, type AvatarState } from "./use-avatar";

// 의상 지도 — 도시·지역 의상 세트를 모을수록 중국 지도의 그 지역이 진하게 채워지고,
// 세트를 다 모으면 보석 보상을 받는다. 모든 지역을 채우면 '중국 일주' 보너스.

// 붙어 있는 도시 이름이 겹치지 않게 자리 조정(기본: 점 위 가운데)
// 지역 요약 — 지도 위에 마우스를 올리면(휴대폰은 누르면) 나온다
const DESC: Record<string, string> = {
  beijing: "중국의 수도. 자금성·만리장성이 있고, 경극과 탕후루로 유명한 정치·문화의 중심지.",
  tianjin: "베이징 옆 항구 도시. 꽈배기 과자 '마화(麻花)'와 만담(相声)의 고장.",
  harbin: "동북 헤이룽장성의 '얼음 도시'. 겨울 빙등제와 러시아풍 거리(중앙대가)가 유명해요.",
  qingdao: "산둥반도의 바닷가 도시. 독일 조차지 시절 건물과 칭다오 맥주로 알려져 있어요.",
  shanghai: "중국 최대의 경제 도시. 와이탄의 근대 건축과 1930년대 치파오·모던 문화의 무대.",
  suzhou: "'동양의 베니스'라 불리는 운하 도시. 고전 정원(园林)과 비단·자수로 유명해요.",
  hangzhou: "시후(西湖)가 있는 저장성의 성도. 룽징차와 우산, 남송의 수도였던 역사.",
  wuhan: "창장(长江)과 한수이가 만나는 중부의 교통 요지. 아침 국수 러간몐(热干面)이 대표 음식.",
  xian: "주·진·한·당 등 13개 왕조의 수도였던 고도(古都). 병마용과 러우자모(肉夹馍)의 도시.",
  chengdu: "쓰촨성의 성도. 판다, 마라 요리, 천극(川剧) 변검(变脸)으로 유명한 여유로운 도시.",
  chongqing: "산과 강 위에 세워진 '산성(山城)'. 훠궈(火锅)와 입체적인 야경으로 알려져 있어요.",
  guangzhou: "광둥성의 성도이자 남방 무역의 관문. 딤섬(早茶)과 광둥어, 샹윈사(香云纱) 비단의 고장.",
  hongkong: "동서양 문화가 섞인 국제 도시. 광둥어를 쓰고, 차찬텡의 파인애플빵·밀크티가 명물.",
  macau: "포르투갈 식민지 시절의 유럽풍 거리가 남은 특별행정구. 에그타르트로 유명해요.",
  guilin: "광시좡족자치구의 산수 도시. '桂林山水甲天下' — 카르스트 봉우리와 리강(漓江) 풍경.",
  guizhou: "산이 많은 서남부 지역. 먀오족의 화려한 은 장식(银饰)과 자수 의상이 유명해요.",
  yunnan: "25개 소수민족이 사는 서남부. 다이족의 물 축제(泼水节)와 리장·다리 고성.",
  tibet: "'세계의 지붕' 칭짱고원. 포탈라궁과 티베트 불교, 장족의 두꺼운 전통 의상 '추바'.",
  xinjiang: "중국 서북 끝, 실크로드의 오아시스. 위구르족의 아틀라스 비단과 도파 모자.",
  mongol: "북쪽 초원 지대. 몽골족의 유목 문화와 전통 의상 '델', 나담 축제로 알려져 있어요.",
};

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
  // 마우스를 올린 지역과 말풍선 위치(지도 상자 기준 px)
  const [hover, setHover] = useState<{ id: string; x: number; y: number } | null>(null);
  const onHover = (id: string) => (e: MouseEvent<SVGElement>) => {
    const box = (e.currentTarget.ownerSVGElement ?? (e.currentTarget as unknown as SVGSVGElement)).parentElement!.getBoundingClientRect();
    setHover({ id, x: e.clientX - box.left, y: e.clientY - box.top });
  };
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
                onMouseMove={r ? onHover(r.id) : undefined}
                onMouseLeave={r ? () => setHover(null) : undefined}
                className={r ? "cursor-pointer" : undefined}
              >
                {!r && <title>{p.name}</title>}
              </path>
            );
          })}
          {/* 마우스를 올린 지역은 살짝, 클릭한 지역은 주황색으로 칠한다 */}
          {hover &&
            hover.id !== sel &&
            CHINA_PROVINCES.filter((p) => COSTUME_REGIONS.find((r) => r.id === hover.id)?.provinces.includes(p.id)).map((p) => (
              <path key={`hov-${p.id}`} d={p.d} fill="#f08a24" fillOpacity={0.35} stroke="#e0701a" strokeWidth={0.9} pointerEvents="none" />
            ))}
          {region &&
            CHINA_PROVINCES.filter((p) => region.provinces.includes(p.id)).map((p) => (
              <path key={`sel-${p.id}`} d={p.d} fill="#f07a1a" fillOpacity={0.85} stroke="#c2410c" strokeWidth={1.3} strokeLinejoin="round" pointerEvents="none" />
            ))}
          {COSTUME_REGIONS.map((r) => {
            const p = prog.get(r.id)!;
            const on = sel === r.id;
            return (
              <g key={r.id} onClick={() => setSel(r.id)} onMouseMove={onHover(r.id)} onMouseLeave={() => setHover(null)} className="cursor-pointer" role="button" aria-label={`${r.name} ${p.have}/${p.total}`}>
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
        {/* 지역 요약 말풍선(마우스) */}
        {hover &&
          (() => {
            const r = COSTUME_REGIONS.find((x) => x.id === hover.id);
            if (!r) return null;
            const pr = prog.get(r.id)!;
            const left = hover.x > 260 ? hover.x - 232 : hover.x + 14;
            return (
              <div
                className="pointer-events-none absolute z-10 w-[220px] rounded-xl2 border border-hairline bg-surface/95 p-2.5 text-left shadow-hsk backdrop-blur"
                style={{ left: Math.max(0, left), top: Math.max(0, hover.y - 20) }}
                role="tooltip"
              >
                <p className="text-[13px] font-bold text-ink">
                  {r.name} <span lang="zh" className="font-cn text-[12px] text-bodytx">{r.name_zh}</span>
                  <span className="ml-1 text-[11.5px] text-seal">
                    {pr.have}/{pr.total}
                  </span>
                </p>
                <p className="mt-1 text-[12px] leading-snug text-bodytx">{DESC[r.id]}</p>
                <p className="mt-1 text-[11px] text-muted">클릭하면 의상 세트를 볼 수 있어요</p>
              </div>
            );
          })()}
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
            <p className="w-full text-[12.5px] leading-snug text-bodytx">{DESC[region.id]}</p>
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
