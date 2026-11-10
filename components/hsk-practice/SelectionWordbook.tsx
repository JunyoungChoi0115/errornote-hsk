"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Plus, Volume2, X } from "lucide-react";
import { loadHskData } from "@/lib/hsk-practice/data";
import { wordInfo, type WordInfo, type WordSources } from "@/lib/hsk-practice/word-info";
import { speak, ttsSupported } from "@/lib/hsk-practice/tts";
import { useWordbook } from "@/lib/hsk-practice/use-progress";
import { loadBasicWords } from "./basic-words";

// 사이트 어디서든 중국어를 드래그(모바일은 길게 눌러 선택)하면 그 자리에 뜻·병음 팝업이 뜨고
// '+ 단어장'으로 나만의 단어장(vocabulary)에 담는다 — 예전 HSK 대비 사이트의 드래그 담기.
// 사전 데이터는 처음 선택할 때만 불러온다(평소 페이지 로딩에 부담 없음).

const ZH = /^[㐀-鿿]+$/;
const STRIP = /[\s0-9A-Za-z，。、；：？！“”‘’（）()《》〈〉…—·.,!?"'~～]/g;

let srcPromise: Promise<WordSources> | null = null;
function loadSources(): Promise<WordSources> {
  if (!srcPromise) {
    srcPromise = Promise.all([
      loadHskData("vocab"),
      loadHskData("dict").catch(() => []),
      loadHskData("trend").catch(() => []),
      loadHskData("idiom").catch(() => []),
      loadHskData("gloss").catch(() => undefined),
      loadBasicWords(),
    ]).then(([vocab, dict, trend, idiom, gloss, basic]) => ({ vocab, dict: [...dict, ...basic], trend, idiom, gloss }));
    srcPromise.catch(() => (srcPromise = null));
  }
  return srcPromise;
}

interface Pop {
  text: string;
  info: WordInfo | null;
  x: number;
  y: number;
  below: boolean;
}

export default function SelectionWordbook() {
  const wordbook = useWordbook();
  const [pop, setPop] = useState<Pop | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const box = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const check = () => {
      const s = window.getSelection();
      if (!s || s.rangeCount === 0 || s.isCollapsed) return;
      // 입력칸 안의 선택이나, 팝업 자신은 무시
      const node = s.anchorNode instanceof Element ? s.anchorNode : s.anchorNode?.parentElement;
      if (!node || node.closest("input, textarea, [contenteditable=true], [data-word-popup-off]")) return;
      if (box.current?.contains(node)) return;
      const text = s.toString().replace(STRIP, "").trim();
      if (!text || text.length > 12 || !ZH.test(text)) return;
      const rect = s.getRangeAt(0).getBoundingClientRect();
      if (!rect.width && !rect.height) return;
      const below = rect.top < 140; // 화면 위쪽이면 아래에 띄운다(모바일 선택 메뉴와 겹치지 않게 기본은 아래)
      const W = Math.min(300, window.innerWidth - 24);
      const x = Math.max(12, Math.min(rect.left + rect.width / 2 - W / 2, window.innerWidth - W - 12));
      const y = below || rect.bottom + 150 < window.innerHeight ? rect.bottom + 10 : rect.top - 10;
      setSaved(false);
      setPop({ text, info: null, x, y, below: below || rect.bottom + 150 < window.innerHeight });
      void loadSources()
        .then((src) => setPop((p) => (p && p.text === text ? { ...p, info: wordInfo(src, text) } : p)))
        .catch(() => {});
    };
    const onChange = () => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(check, 350);
    };
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setPop(null);
    };
    const onScroll = () => setPop(null);
    document.addEventListener("selectionchange", onChange);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (timer.current) clearTimeout(timer.current);
      document.removeEventListener("selectionchange", onChange);
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  if (!pop) return null;
  const has = saved || wordbook.has(pop.text);
  const W = Math.min(300, typeof window !== "undefined" ? window.innerWidth - 24 : 300);

  return (
    <div
      ref={box}
      role="dialog"
      aria-label={`${pop.text} 단어장에 담기`}
      className="hsk-no-print fixed z-[60] rounded-xl2 border border-hairline bg-surface p-3 shadow-hsk"
      style={{ left: pop.x, top: pop.y, width: W, transform: pop.below ? undefined : "translateY(-100%)" }}
    >
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5">
            <b lang="zh" className="font-cn text-[18px] text-seal">
              {pop.text}
            </b>
            {pop.info?.p && <span className="text-[13px] text-bodytx">{pop.info.p}</span>}
          </p>
          <p className="mt-0.5 text-[12.5px] leading-snug text-bodytx">
            {pop.info ? pop.info.k || "사전에 없는 단어예요. 그래도 담을 수 있어요." : "뜻 찾는 중…"}
            {pop.info?.pos && <span className="ml-1 text-[11px] text-muted">[{pop.info.pos}]</span>}
          </p>
        </div>
        <button type="button" onClick={() => setPop(null)} aria-label="닫기" className="text-muted hover:text-ink">
          <X size={15} aria-hidden />
        </button>
      </div>
      <div className="mt-2 flex items-center gap-1.5">
        {ttsSupported() && (
          <button
            type="button"
            onClick={() => speak(pop.text)}
            aria-label="발음 듣기"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-hairline bg-raise text-bodytx hover:text-seal"
          >
            <Volume2 size={15} aria-hidden />
          </button>
        )}
        <button
          type="button"
          disabled={has || busy}
          onClick={async () => {
            setBusy(true);
            try {
              const ok = await wordbook.add({ h: pop.text, p: pop.info?.p || undefined, k: pop.info?.k || undefined });
              if (ok) {
                setSaved(true);
                try {
                  window.getSelection()?.removeAllRanges();
                } catch {
                  /* noop */
                }
              }
            } finally {
              setBusy(false);
            }
          }}
          className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-seal py-1.5 text-[13px] font-semibold text-white disabled:opacity-60"
        >
          {has ? (
            <>
              <Check size={14} aria-hidden /> 단어장에 담겼어요
            </>
          ) : (
            <>
              <Plus size={14} aria-hidden /> {busy ? "담는 중…" : "내 단어장에 담기"}
            </>
          )}
        </button>
      </div>
    </div>
  );
}
