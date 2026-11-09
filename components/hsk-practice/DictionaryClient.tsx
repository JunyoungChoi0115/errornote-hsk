"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { useHskData } from "@/lib/hsk-practice/data";
import { useHskProgress, useWordbook } from "@/lib/hsk-practice/use-progress";
import { pinKey } from "@/lib/hsk-practice/word-info";
import type { SrsCard, VocabItem } from "@/lib/hsk-practice/types";
import { LoadState, PageHead, Seg, SpeakButton } from "./ui";

// 사전 — HSK 5·6급 어휘 전체(예문 있는 학습 단어 + 단어 사전)를 한자·병음·뜻으로 검색.

type Filter = "all" | "5" | "6" | "study";
const PAGE = 60;

function statusOf(c?: SrsCard) {
  if (!c) return null;
  if ((c.interval || 0) >= 21) return { label: "장기 기억", cls: "bg-jade" };
  if (c.state === "review") return { label: "복습 중", cls: "bg-focus" };
  if (c.state === "learning" || c.introduced) return { label: "학습 중", cls: "bg-gold" };
  return null;
}

export default function DictionaryClient() {
  const { data, error } = useHskData("vocab", "dict");
  const { progress, update } = useHskProgress();
  const wordbook = useWordbook();
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [limit, setLimit] = useState(PAGE);

  const all = useMemo(() => {
    if (!data) return [] as (VocabItem & { fromDict?: boolean })[];
    const seen = new Set(data.vocab.map((v) => v.h));
    const merged: (VocabItem & { fromDict?: boolean })[] = data.vocab.concat(
      data.dict.filter((d) => !seen.has(d.h)).map((d) => ({ ...d, fromDict: true })),
    );
    return merged.sort((a, b) => pinKey(a.p).localeCompare(pinKey(b.p)) || a.h.localeCompare(b.h));
  }, [data]);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    const qk = pinKey(s);
    return all.filter((v) => {
      if (filter === "5" && v.lv !== 5) return false;
      if (filter === "6" && v.lv !== 6) return false;
      if (filter === "study" && !statusOf(progress?.cards[v.h])) return false;
      if (s) return v.h.includes(s) || v.p.toLowerCase().includes(s) || (!!qk && pinKey(v.p).includes(qk)) || v.k.toLowerCase().includes(s);
      return true;
    });
  }, [all, filter, q, progress]);

  if (!data) return <LoadState error={error} />;

  return (
    <div className="space-y-3">
      <PageHead eyebrow="词典 · 사전" title="HSK 5·6급 단어 사전" sub={`수록 어휘 ${all.length.toLocaleString()}개를 한자·병음·뜻으로 찾아요.`} />
      <label className="flex items-center gap-2 rounded-xl2 border border-line2 bg-surface px-3 py-2.5 focus-within:border-focus">
        <Search size={16} className="text-muted" aria-hidden />
        <input
          id="hsk-dict-search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setLimit(PAGE);
          }}
          placeholder="한자 · 병음(성조 없이도) · 뜻"
          className="min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-muted"
        />
      </label>
      <Seg
        label="필터"
        options={[
          { value: "all", label: "전체" },
          { value: "5", label: "5급" },
          { value: "6", label: "6급" },
          { value: "study", label: "학습 중" },
        ]}
        value={filter}
        onChange={(v) => {
          setFilter(v);
          setLimit(PAGE);
        }}
      />
      <p className="text-[12px] text-muted">{list.length.toLocaleString()}개</p>
      <ul className="overflow-hidden rounded-xl3 border border-hairline bg-surface">
        {list.slice(0, limit).map((v) => {
          const c = progress?.cards[v.h];
          const st = statusOf(c);
          const isOpen = open === v.h;
          const inWb = wordbook.has(v.h);
          return (
            <li key={v.h} className="border-b border-hairline last:border-b-0">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpen(isOpen ? null : v.h)}
                className="flex w-full items-center gap-3 px-3.5 py-2.5 text-left"
              >
                <span lang="zh" className="w-[4.5em] flex-none font-cn-sans text-[18px] text-ink">
                  {v.h}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="hsk-pinyin text-[13px]">{v.p}</span> <span className="text-[13px] text-bodytx">{v.k}</span>
                </span>
                <span className={`h-2 w-2 flex-none rounded-full ${st ? st.cls : "bg-surface-2"}`} title={st?.label ?? "미학습"} />
              </button>
              {isOpen && (
                <div className="space-y-2 px-3.5 pb-3.5">
                  <p className="text-[11px] font-semibold text-muted">
                    HSK {v.lv}
                    {v.pos ? ` · ${v.pos}` : ""}
                    {v.th ? ` · ${v.th}` : ""}
                    {st ? ` · ${st.label}` : ""}
                  </p>
                  {v.ex && (
                    <div>
                      <p lang="zh" className="font-cn-sans text-[15px] text-ink">
                        {v.ex}
                      </p>
                      <p className="font-serif text-[13px] italic text-bodytx">{v.ep}</p>
                      <p className="text-[13px] text-bodytx">{v.ek}</p>
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <SpeakButton text={v.h} label="단어" small />
                    {v.ex && <SpeakButton text={v.ex} label="예문" small />}
                    <button
                      type="button"
                      disabled={inWb}
                      onClick={() => void wordbook.add({ h: v.h, p: v.p, k: v.k })}
                      className="rounded-full border border-line2 bg-raise px-2.5 py-1 text-[12px] font-semibold text-bodytx disabled:opacity-50"
                    >
                      {inWb ? "단어장에 있음" : "+ 단어장"}
                    </button>
                    {!v.fromDict && progress && (
                      <button
                        type="button"
                        onClick={() =>
                          update((p) => {
                            const card = p.cards[v.h] || (p.cards[v.h] = { state: "new", ease: 2.5, interval: 0, reps: 0 });
                            card.suspended = !card.suspended;
                          })
                        }
                        className="rounded-full border border-line2 bg-raise px-2.5 py-1 text-[12px] font-semibold text-bodytx"
                      >
                        {c?.suspended ? "학습에 다시 넣기" : "학습에서 제외"}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </li>
          );
        })}
        {!list.length && <li className="px-4 py-8 text-center text-sm text-bodytx">결과가 없어요.</li>}
      </ul>
      {list.length > limit && (
        <button type="button" className="hsk-btn ghost w-full" onClick={() => setLimit((l) => l + PAGE)}>
          더 보기 ({list.length - limit}개 남음)
        </button>
      )}
    </div>
  );
}
