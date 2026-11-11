"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, CornerDownLeft, Plus, Search, Volume2, X } from "lucide-react";
import { loadHskData } from "@/lib/hsk-practice/data";
import { pinKey, wordInfo, type WordSources } from "@/lib/hsk-practice/word-info";
import { speak, ttsSupported } from "@/lib/hsk-practice/tts";
import { useWordbook } from "@/lib/hsk-practice/use-progress";
import { loadBasicWords } from "./basic-words";
import { useTx } from "@/lib/ui-i18n";
import { DAILY_PROMPTS } from "@/lib/hsk-practice/daily-writing";

// 작문 옆 따라다니는 사전 — 한자·병음·한국어 뜻 어느 것으로든 찾고,
// 찾아본 단어는 자동으로 내 단어장(vocabulary)에 담는다. 사전에 없는 단어는 직접 추가(내 사전 + 단어장).

interface Entry {
  h: string;
  p: string;
  k: string;
  pos?: string;
  mine?: boolean;
}

const CUSTOM = "en-custom-dict-v1";
const HAN = /[㐀-鿿]/;
const LATIN = /^[a-zA-Züāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ\s']+$/;

function loadCustom(): Entry[] {
  try {
    const raw = window.localStorage.getItem(CUSTOM);
    return raw ? (JSON.parse(raw) as Entry[]) : [];
  } catch {
    return [];
  }
}
function saveCustom(list: Entry[]) {
  try {
    window.localStorage.setItem(CUSTOM, JSON.stringify(list));
  } catch {
    /* 저장 불가 — 단어장에는 그대로 담긴다 */
  }
}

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

function buildIndex(src: WordSources, custom: Entry[]): Entry[] {
  const seen = new Set<string>();
  const out: Entry[] = [];
  const push = (e: Entry) => {
    const key = `${e.h}|${pinKey(e.p)}`;
    if (!e.h || seen.has(key)) return;
    seen.add(key);
    out.push(e);
  };
  custom.forEach((e) => push({ ...e, mine: true }));
  src.vocab.forEach((x) => push({ h: x.h, p: x.p, k: x.k, pos: x.pos }));
  (src.dict ?? []).forEach((x) => push({ h: x.h, p: x.p, k: x.k, pos: x.pos }));
  (src.trend ?? []).forEach((x) => push({ h: x.h, p: x.p, k: x.k, pos: x.pos }));
  Object.entries(src.gloss?.gloss ?? {}).forEach(([h, g]) => push({ h, p: g.p, k: g.k }));
  (src.idiom ?? []).forEach((x) => push({ h: x.h, p: x.p, k: x.k, pos: "성어" }));
  // 사전(HSK 5·6급 위주)에 없는 기초 단어 — 오늘의 작문 힌트 단어도 찾을 수 있게
  DAILY_PROMPTS.forEach((dp) => dp.words.forEach((w) => push({ h: w.h, p: w.p, k: w.k })));
  return out;
}

function search(index: Entry[], raw: string): Entry[] {
  const q = raw.trim();
  if (!q) return [];
  let scored: [Entry, number][];
  if (HAN.test(q)) {
    scored = index.flatMap((e): [Entry, number][] =>
      e.h === q ? [[e, 0]] : e.h.startsWith(q) ? [[e, 1]] : e.h.includes(q) ? [[e, 2]] : [],
    );
  } else if (LATIN.test(q)) {
    const k = pinKey(q);
    if (!k) return [];
    scored = index.flatMap((e): [Entry, number][] => {
      const pk = pinKey(e.p);
      return pk === k ? [[e, 0]] : pk.startsWith(k) ? [[e, 1]] : [];
    });
  } else {
    scored = index.flatMap((e): [Entry, number][] => {
      if (!e.k.includes(q)) return [];
      const exact = e.k.split(/[,;·/()\s]+/).some((w) => w === q || w === `${q}다`);
      return [[e, exact ? 0 : 1]];
    });
  }
  return scored
    .sort((a, b) => a[1] - b[1] || a[0].h.length - b[0].h.length)
    .slice(0, 8)
    .map(([e]) => e);
}

/** 품사 — 자료에 없으면 뜻풀이로 추정 */
function posOf(e: Entry): { label: string; guessed: boolean } | null {
  if (e.pos) return { label: e.pos, guessed: false };
  const first = e.k.split(/[,;，、/]/)[0].trim();
  if (!first) return null;
  if (/(하다|되다|시키다)$/.test(first)) return { label: "동사·형용사", guessed: true };
  if (/[가-힣]다$/.test(first)) return { label: /(이다|롭다|스럽다|답다|없다|있다|같다|싶다)$/.test(first) ? "형용사" : "동사", guessed: true };
  return { label: "명사", guessed: true };
}

const meaningKeys = (k: string) =>
  k
    .replace(/\([^)]*\)/g, "")
    .split(/[,;，、/·]/)
    .map((w) => w.trim().replace(/(하다|되다|이다|다)$/, ""))
    .filter((w) => w.length >= 2);

/** 연관어 — 같은 글자가 들어간 말 + 뜻이 비슷한 말 */
function related(index: Entry[], e: Entry): { shared: Entry[]; similar: Entry[] } {
  const chars = [...new Set([...e.h].filter((c) => HAN.test(c)))];
  const shared: { e: Entry; s: number }[] = [];
  const keys = new Set(meaningKeys(e.k));
  const similar: Entry[] = [];
  for (const x of index) {
    if (x.h === e.h || !HAN.test(x.h) || x.h.length > 4) continue;
    if (chars.length && x.h.length >= 2) {
      const hit = chars.filter((c) => x.h.includes(c)).length;
      if (hit) shared.push({ e: x, s: hit * 10 + (x.h[0] === e.h[0] ? 3 : 0) + (x.pos ? 1 : 0) - x.h.length });
    }
    if (keys.size && similar.length < 6 && meaningKeys(x.k).some((w) => keys.has(w))) similar.push(x);
  }
  shared.sort((a, b) => b.s - a.s);
  return { shared: shared.slice(0, 8).map((x) => x.e), similar: similar.slice(0, 5) };
}

export default function WritingDictionary({
  onInsert,
  onClose,
  className = "max-h-[calc(100dvh-7rem)]",
  label,
}: {
  /** 없으면(단어 탭 등) '글에 넣기' 대신 발음·뜻 보기만 */
  onInsert?: (h: string) => void;
  label?: string;
  onClose?: () => void;
  className?: string;
}) {
  const wordbook = useWordbook();
  const tx = useTx();
  label ??= tx("작문 사전", "Dictionary", "写作词典");
  const [src, setSrc] = useState<WordSources | null>(null);
  const [custom, setCustom] = useState<Entry[]>([]);
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<Entry | null>(null);
  const [recent, setRecent] = useState<Entry[]>([]);
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({ h: "", p: "", k: "" });
  const [msg, setMsg] = useState("");

  useEffect(() => {
    setCustom(loadCustom());
    void loadSources().then(setSrc).catch(() => {});
  }, []);

  const index = useMemo(() => (src ? buildIndex(src, custom) : []), [src, custom]);
  const results = useMemo(() => search(index, q), [index, q]);
  const notFound = Boolean(q.trim()) && src !== null && results.length === 0;

  // 찾아본 단어 → 자동으로 단어장에 담기
  const lookUp = async (e: Entry) => {
    setPicked(e);
    setRecent((r) => [e, ...r.filter((x) => x.h !== e.h)].slice(0, 8));
    if (!wordbook.has(e.h)) {
      const ok = await wordbook.add({ h: e.h, p: e.p, k: e.k });
      setMsg(ok ? tx(`‘${e.h}’ 단어장에 담았어요`, `Added ‘${e.h}’ to your wordbook`, `已将“${e.h}”加入生词本`) : tx("단어장에 담지 못했어요 (로그인 확인)", "Couldn't add to wordbook (check login)", "未能加入生词本（请确认登录）"));
    } else setMsg(tx(`‘${e.h}’ 은(는) 이미 단어장에 있어요`, `‘${e.h}’ is already in your wordbook`, `“${e.h}”已在生词本中`));
  };

  const openAdd = () => {
    const t = q.trim();
    let h = "",
      p = "",
      k = "";
    if (HAN.test(t)) {
      h = t;
      if (src) {
        const guess = wordInfo(src, t);
        p = guess.p;
      }
    } else if (LATIN.test(t)) p = t;
    else k = t;
    setForm({ h, p, k });
    setAddOpen(true);
  };

  const saveNew = async () => {
    const e: Entry = { h: form.h.trim(), p: form.p.trim(), k: form.k.trim() };
    if (!HAN.test(e.h) || !e.k) {
      setMsg(tx("한자와 뜻은 꼭 적어 주세요", "Characters and meaning are required", "汉字和释义为必填"));
      return;
    }
    const next = [e, ...custom.filter((x) => x.h !== e.h)];
    setCustom(next);
    saveCustom(next);
    setAddOpen(false);
    setQ(e.h);
    await lookUp({ ...e, mine: true });
  };

  return (
    <aside className={`hsk-card flex flex-col p-3 ${className}`} aria-label={label}>
      <div className="flex items-center justify-between">
        <p className="hsk-eyebrow">🔍 {tx("사전 · 찾은 단어는 단어장에", "Dictionary · lookups go to your wordbook", "词典 · 查过的词存入生词本")}</p>
        {onClose && (
          <button type="button" onClick={onClose} aria-label={tx("사전 닫기", "Close dictionary", "关闭词典")} className="text-muted hover:text-ink">
            <X size={16} aria-hidden />
          </button>
        )}
      </div>
      <form
        className="mt-2 flex items-center gap-1.5 rounded-lg border border-line2 bg-surface px-2.5 focus-within:border-focus"
        onSubmit={(ev) => {
          ev.preventDefault();
          if (results[0]) void lookUp(results[0]);
          else if (notFound) openAdd();
        }}
      >
        <Search size={15} className="text-muted" aria-hidden />
        <input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPicked(null);
            setAddOpen(false);
            setMsg("");
          }}
          placeholder={tx("한자 · 병음 · 한국어 뜻", "Characters · pinyin · Korean meaning", "汉字 · 拼音 · 韩语释义")}
          aria-label={tx("단어 검색", "Search words", "搜索单词")}
          className="min-w-0 flex-1 bg-transparent py-2 text-[14px] text-ink outline-none"
        />
      </form>
      {msg && <p className="mt-1.5 text-[12px] font-semibold text-jade">{msg}</p>}

      <div className="mt-2 min-h-0 flex-1 space-y-1.5 overflow-y-auto">
        {!src && q && <p className="text-[12.5px] text-muted">{tx("사전 불러오는 중…", "Loading dictionary…", "正在加载词典…")}</p>}

        {picked && (
          <div className="rounded-lg border border-seal bg-surface-2 p-2.5">
            <p className="flex items-center gap-1.5">
              <b lang="zh" className="font-cn text-[20px] text-seal">
                {picked.h}
              </b>
              <span className="text-[13px] text-bodytx">{picked.p}</span>
              {ttsSupported() && (
                <button type="button" onClick={() => speak(picked.h)} aria-label={tx("발음 듣기", "Listen", "听发音")} className="ml-auto text-bodytx hover:text-seal">
                  <Volume2 size={15} aria-hidden />
                </button>
              )}
            </p>
            <p className="mt-0.5 text-[13px] text-ink">
              {picked.k}
            </p>
            {(() => {
              const pos = posOf(picked);
              return pos ? (
                <p className="mt-1 text-[12px]">
                  <span className="rounded bg-surface px-1.5 py-0.5 font-semibold text-ink">{tx("품사", "Part of speech", "词性")}: {pos.label}</span>
                  {pos.guessed && <span className="ml-1 text-[11px] text-muted">({tx("뜻풀이로 추정", "guessed", "推测")})</span>}
                </p>
              ) : null;
            })()}
            {(() => {
              const rel = related(index, picked);
              const chip = (x: Entry) => (
                <button
                  key={`${x.h}-${x.p}`}
                  type="button"
                  onClick={() => {
                    setQ(x.h);
                    void lookUp(x);
                  }}
                  title={`${x.p} ${x.k}`}
                  className="rounded-md border border-hairline bg-surface px-1.5 py-0.5 text-left text-[12px] hover:border-seal"
                >
                  <span lang="zh" className="font-cn font-semibold text-ink">
                    {x.h}
                  </span>
                  <span className="ml-1 text-muted">{x.k.split(/[,;，]/)[0].slice(0, 10)}</span>
                </button>
              );
              return rel.shared.length || rel.similar.length ? (
                <div className="mt-2 space-y-1.5 border-t border-hairline pt-2">
                  {rel.shared.length > 0 && (
                    <div>
                      <p className="text-[11px] font-semibold text-muted">{tx("같은 글자가 들어간 말", "Words with the same characters", "含相同汉字的词")}</p>
                      <div className="mt-0.5 flex flex-wrap gap-1">{rel.shared.map(chip)}</div>
                    </div>
                  )}
                  {rel.similar.length > 0 && (
                    <div>
                      <p className="text-[11px] font-semibold text-muted">{tx("뜻이 비슷한 말", "Similar meaning", "近义词")}</p>
                      <div className="mt-0.5 flex flex-wrap gap-1">{rel.similar.map(chip)}</div>
                    </div>
                  )}
                </div>
              ) : null;
            })()}
            <div className="mt-2 flex items-center gap-2">
              {onInsert && (
                <button type="button" onClick={() => onInsert(picked.h)} className="inline-flex items-center gap-1 rounded-lg bg-seal px-2.5 py-1 text-[12.5px] font-semibold text-white">
                  <CornerDownLeft size={13} aria-hidden /> {tx("글에 넣기", "Insert", "插入")}
                </button>
              )}
              {wordbook.has(picked.h) && (
                <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-jade">
                  <Check size={13} aria-hidden /> {tx("단어장에 있음", "In wordbook", "已在生词本")}
                </span>
              )}
            </div>
          </div>
        )}

        {results
          .filter((e) => e.h !== picked?.h)
          .map((e) => (
            <button
              key={`${e.h}-${e.p}`}
              type="button"
              onClick={() => void lookUp(e)}
              className="block w-full rounded-lg border border-hairline bg-raise px-2.5 py-1.5 text-left hover:border-seal"
            >
              <span lang="zh" className="font-cn text-[15px] font-semibold text-ink">
                {e.h}
              </span>
              <span className="ml-1.5 text-[12px] text-bodytx">{e.p}</span>
              {posOf(e) && <span className="ml-1 text-[10.5px] text-muted">[{posOf(e)!.label}]</span>}
              {e.mine && <span className="ml-1 rounded bg-gold/15 px-1 text-[10.5px] text-ink">{tx("내 사전", "Mine", "我的词典")}</span>}
              <span className="block truncate text-[12.5px] text-muted">{e.k}</span>
            </button>
          ))}

        {notFound && !addOpen && (
          <div className="rounded-lg border border-dashed border-line2 p-2.5 text-[12.5px] text-bodytx">
            {tx(`‘${q.trim()}’ 은(는) 사전에 없어요.`, `‘${q.trim()}’ isn't in the dictionary.`, `词典中没有“${q.trim()}”。`)}
            <button type="button" onClick={openAdd} className="mt-1.5 flex items-center gap-1 font-semibold text-seal">
              <Plus size={14} aria-hidden /> {tx("이 단어 직접 추가하기", "Add this word myself", "自己添加这个词")}
            </button>
          </div>
        )}

        {addOpen && (
          <form
            className="space-y-1.5 rounded-lg border border-seal bg-surface-2 p-2.5"
            onSubmit={(ev) => {
              ev.preventDefault();
              void saveNew();
            }}
          >
            <p className="text-[12px] font-semibold text-ink">{tx("새 단어 추가 → 내 사전 + 단어장", "New word → my dictionary + wordbook", "添加新词 → 我的词典 + 生词本")}</p>
            {(
              [
                ["h", tx("한자 (필수)", "Characters (required)", "汉字（必填）"), "zh"],
                ["p", tx("병음", "Pinyin", "拼音"), "en"],
                ["k", tx("뜻 (필수)", "Meaning (required)", "释义（必填）"), "ko"],
              ] as const
            ).map(([key, label, lang]) => (
              <input
                key={key}
                lang={lang}
                value={form[key]}
                onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                placeholder={label}
                aria-label={label}
                className="w-full rounded-md border border-line2 bg-surface px-2 py-1.5 text-[13px] text-ink outline-none focus:border-focus"
              />
            ))}
            <div className="flex gap-1.5">
              <button type="submit" className="flex-1 rounded-md bg-seal py-1.5 text-[12.5px] font-semibold text-white">
                {tx("추가하고 단어장에 담기", "Add to wordbook", "添加并存入生词本")}
              </button>
              <button type="button" onClick={() => setAddOpen(false)} className="rounded-md border border-line2 px-2.5 text-[12.5px] text-bodytx">
                {tx("취소", "Cancel", "取消")}
              </button>
            </div>
          </form>
        )}

        {!q && recent.length === 0 && (
          <p className="text-[12.5px] leading-relaxed text-muted">
            {tx("쓰다가 막히는 단어를 찾아보세요. 예:", "Look up any word you get stuck on. e.g.", "写作时卡住的词可以在这里查。例：")} <span lang="zh">放假</span> · fangjia · 방학
          </p>
        )}

        {recent.length > 0 && (
          <div className="border-t border-hairline pt-2">
            <p className="text-[11.5px] font-semibold text-muted">{tx("방금 찾은 단어", "Recent lookups", "刚查过的词")}</p>
            <ul className="mt-1 flex flex-wrap gap-1">
              {recent.map((e) => (
                <li key={e.h}>
                  <button
                    type="button"
                    onClick={() => (onInsert ? onInsert(e.h) : void lookUp(e))}
                    title={onInsert ? `${e.p} ${e.k} — ${tx("눌러서 글에 넣기", "tap to insert", "点击插入")}` : `${e.p} ${e.k}`}
                    className="rounded-md border border-hairline bg-raise px-2 py-0.5 font-cn text-[13px] text-ink hover:border-seal"
                  >
                    {e.h}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </aside>
  );
}
