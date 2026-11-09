"use client";

import { useEffect, useRef } from "react";
import { SEASON_SCENE_MARKUP } from "@/lib/theme/season-scene-markup";
import { SEASON_EVENT, autoSeason, type Season } from "@/lib/theme/preferences";

// HSK 대비 사이트의 사계절 수묵화 배경(고정, 콘텐츠 뒤).
// 정적 SVG 는 마크업 문자열로 넣고, 꽃잎·단풍·눈 같은 흩날리는 요소는
// 원본 buildScene 과 같은 시드 난수로 계절별 1회만 그린다.

const NS = "http://www.w3.org/2000/svg";

function rnd(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

function svgEl(tag: string, attrs: Record<string, string | number>) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, String(attrs[k]));
  return e;
}

function flower(x: number, y: number, r: number, fill: string, core: string) {
  const g = svgEl("g", {});
  for (let k = 0; k < 5; k++) {
    const a = ((k * 72 - 90) * Math.PI) / 180;
    g.append(svgEl("circle", { cx: x + Math.cos(a) * r, cy: y + Math.sin(a) * r, r: r * 0.95, fill }));
  }
  g.append(svgEl("circle", { cx: x, cy: y, r: r * 0.45, fill: core }));
  return g;
}

function maple(x: number, y: number, sz: number, fill: string) {
  const pts: string[] = [];
  for (let k = 0; k < 10; k++) {
    const a = ((k * 36 - 90) * Math.PI) / 180;
    const rr = k % 2 ? sz * 0.45 : sz;
    pts.push(`${(x + Math.cos(a) * rr).toFixed(1)},${(y + Math.sin(a) * rr).toFixed(1)}`);
  }
  return svgEl("polygon", { points: pts.join(" "), fill });
}

function buildScene(root: HTMLElement, sn: Season, drawn: Set<Season>) {
  if (drawn.has(sn)) return;
  drawn.add(sn);
  const r = rnd(sn.length * 97 + 13);
  const sc = root.querySelector<HTMLElement>(`.sc-${sn}`);
  const fa = sc?.querySelector(".fallers");
  if (!sc || !fa) return;

  if (sn === "spring") {
    const bl = root.querySelector("#spBloom");
    if (!bl) return;
    ["spA", "spB", "spC", "spD", "spE", "spF", "spT"].forEach((id) => {
      const pth = root.querySelector<SVGPathElement>(`#${id}`);
      if (!pth) return;
      let L = 0;
      try {
        L = pth.getTotalLength();
      } catch {
        /* 렌더 전 등 */
      }
      const n = id === "spT" ? 3 : Math.max(3, Math.round(L / 38));
      for (let i = 0; i < n; i++) {
        const pt = pth.getPointAtLength(L * (id === "spT" ? 0.75 + i * 0.1 : (i + 0.6) / n));
        const peach = r() < 0.6;
        bl.append(
          flower(pt.x + (r() - 0.5) * 26, pt.y + (r() - 0.5) * 22, 5 + r() * 4, peach ? "#F5BFCB" : "#FCE3E3", peach ? "#E58FA2" : "#F0B9A8"),
        );
        if (r() < 0.5) bl.append(flower(pt.x + (r() - 0.5) * 40, pt.y + (r() - 0.5) * 30, 3.5 + r() * 2, "#F9D3DB", "#E9A0B0"));
      }
    });
    for (let i = 0; i < 18; i++) {
      const x = r() * 1200;
      const y = r() * 700;
      const g = svgEl("g", { class: "drift" }) as SVGGElement;
      g.style.animationDelay = `${-r() * 14}s`;
      g.append(
        svgEl("ellipse", { cx: x, cy: y, rx: 6, ry: 3.6, fill: r() < 0.6 ? "#F5BFCB" : "#FBE0E3", transform: `rotate(${r() * 180} ${x} ${y})` }),
      );
      fa.append(g);
    }
  } else if (sn === "autumn") {
    const cs = ["#F2B49C", "#F4C892", "#EFA39A", "#F6D9A6"];
    for (let i = 0; i < 16; i++) {
      const x = r() * 1200;
      const y = 60 + r() * 620;
      const g = svgEl("g", { class: "drift" }) as SVGGElement;
      g.style.animationDelay = `${-r() * 14}s`;
      g.append(maple(x, y, 8 + r() * 5, cs[i % 4]));
      fa.append(g);
    }
  } else if (sn === "winter") {
    for (let i = 0; i < 60; i++) {
      const x = r() * 1200;
      const g = svgEl("g", { class: "fallsnow" }) as SVGGElement;
      g.style.animationDuration = `${10 + r() * 14}s`;
      g.style.animationDelay = `${-r() * 24}s`;
      g.append(svgEl("circle", { cx: x, cy: 0, r: 1.5 + r() * 3, fill: "#FFFFFF", opacity: 0.95 }));
      fa.append(g);
    }
  }
}

function currentSeason(): Season {
  const s = document.documentElement.dataset.season;
  return s === "spring" || s === "summer" || s === "autumn" || s === "winter" ? s : autoSeason();
}

export default function SeasonScene() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const drawn = new Set<Season>();
    buildScene(root, currentSeason(), drawn);
    const onChange = (e: Event) => buildScene(root, (e as CustomEvent<Season>).detail, drawn);
    window.addEventListener(SEASON_EVENT, onChange);
    return () => window.removeEventListener(SEASON_EVENT, onChange);
  }, []);

  return (
    <div
      id="scene"
      ref={ref}
      aria-hidden="true"
      // 정적 SVG 마크업(외부 입력 없음). React 가 재조정하지 않도록 한 번만 주입한다.
      dangerouslySetInnerHTML={{ __html: SEASON_SCENE_MARKUP }}
      suppressHydrationWarning
    />
  );
}
