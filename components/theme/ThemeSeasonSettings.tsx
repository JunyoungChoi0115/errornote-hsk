"use client";

import { useEffect, useState } from "react";
import {
  SEASON_OPTIONS,
  THEME_OPTIONS,
  getSeasonPref,
  getThemePref,
  setSeasonPref,
  setThemePref,
  type SeasonPref,
  type ThemePref,
} from "@/lib/theme/preferences";

// 설정 화면용 — HSK 대비 사이트의 "테마 / 배경 계절" 세그먼트 버튼을 그대로 옮김.
function Seg<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T | null;
  onChange: (v: T) => void;
}) {
  return (
    <div>
      <p className="mb-2 text-xs font-semibold text-muted">{label}</p>
      <div role="radiogroup" aria-label={label} className="flex rounded-xl border border-line2 bg-surface-2 p-1">
        {options.map((o) => {
          const on = o.value === value;
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onChange(o.value)}
              className={`flex-1 rounded-lg px-2 py-1.5 text-[13px] font-semibold transition-colors ${
                on ? "bg-surface text-ink shadow-sm" : "text-bodytx hover:text-ink"
              }`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function ThemeSeasonSettings() {
  // 서버 렌더에서는 localStorage 를 모르므로 마운트 후 값을 채운다.
  const [theme, setTheme] = useState<ThemePref | null>(null);
  const [season, setSeason] = useState<SeasonPref | null>(null);

  useEffect(() => {
    setTheme(getThemePref());
    setSeason(getSeasonPref());
  }, []);

  return (
    <section className="space-y-4 rounded-xl2 border border-hairline bg-surface p-4 shadow-hsk">
      <h2 className="text-base font-semibold text-ink">화면</h2>
      <Seg
        label="테마"
        options={THEME_OPTIONS}
        value={theme}
        onChange={(v) => {
          setThemePref(v);
          setTheme(v);
        }}
      />
      <Seg
        label="배경 계절"
        options={SEASON_OPTIONS}
        value={season}
        onChange={(v) => {
          setSeasonPref(v);
          setSeason(v);
        }}
      />
      <p className="text-[11.5px] text-muted">이 설정은 지금 쓰는 브라우저에만 저장됩니다.</p>
    </section>
  );
}
