"use client";

import { useCallback, useEffect, useState } from "react";
import { LoadState } from "./ui";

// 운영자: 今日热词 직접 등록(한 개씩 / 여러 줄 붙여넣기) · 목록 · 숨기기.

const CATS = [
  { key: "society", label: "시사" },
  { key: "economy", label: "경제" },
  { key: "entertainment", label: "연예" },
  { key: "daily", label: "문화" },
  { key: "game", label: "게임" },
  { key: "meme", label: "밈" },
] as const;
const CAT_BY_LABEL: Record<string, string> = Object.fromEntries(CATS.flatMap((c) => [[c.label, c.key], [c.key, c.key]]));

interface Row {
  id: string;
  term: string;
  category: string;
  pinyin: string | null;
  meaning: string | null;
  example: string | null;
  status: "active" | "dormant";
  impressions: number;
  likes: number;
  dislikes: number;
}
type NewWord = { term: string; pinyin: string; meaning: string; example: string; example_pinyin: string; example_meaning: string; category: string };

const empty: NewWord = { term: "", pinyin: "", meaning: "", example: "", example_pinyin: "", example_meaning: "", category: "meme" };

/** 한 줄: 한자 | 병음 | 뜻 | 예문 | 분야 | 예문 병음 | 예문 뜻  (구분자는 | 또는 탭, 뒤 두 칸은 선택) */
function parseLines(text: string): NewWord[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const [term = "", pinyin = "", meaning = "", example = "", cat = "", example_pinyin = "", example_meaning = ""] = l.split(/\s*[|\t]\s*/);
      return { term, pinyin, meaning, example, example_pinyin, example_meaning, category: CAT_BY_LABEL[cat.trim()] ?? "meme" };
    })
    .filter((w) => w.term && w.meaning);
}

export default function AdminHotwords() {
  const [list, setList] = useState<Row[] | null>(null);
  const [one, setOne] = useState<NewWord>(empty);
  const [bulk, setBulk] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(async () => {
    const r = await fetch("/api/hsk-practice/admin/hotwords", { cache: "no-store" });
    const j = await r.json().catch(() => ({}));
    setList(r.ok ? j.items ?? [] : []);
    if (!r.ok) setMsg({ ok: false, text: j.error || "불러오지 못했어요" });
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const add = async (items: NewWord[]) => {
    if (!items.length) {
      setMsg({ ok: false, text: "한자와 뜻이 있는 줄이 없어요." });
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      const r = await fetch("/api/hsk-practice/admin/hotwords", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "등록하지 못했어요");
      setMsg({ ok: true, text: `${j.added}개 등록했어요${j.skipped ? ` (이미 있는 ${j.skipped}개는 건너뜀)` : ""}. 학생 홈 카드뉴스에 바로 나와요.` });
      setOne(empty);
      setBulk("");
      void load();
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (row: Row) => {
    const status = row.status === "active" ? "dormant" : "active";
    const r = await fetch("/api/hsk-practice/admin/hotwords", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: row.id, status }),
    });
    if (r.ok) setList((l) => (l ?? []).map((x) => (x.id === row.id ? { ...x, status } : x)));
  };

  const input = "w-full rounded-lg border border-line2 bg-surface px-3 py-2 text-[14px] text-ink outline-none focus:border-focus";
  const preview = parseLines(bulk);

  return (
    <div className="space-y-4">
      <p className="text-[12.5px] leading-relaxed text-bodytx">
        학생 홈 &lsquo;今日热词&rsquo; 카드뉴스에 나올 단어를 직접 넣어요. AI 없이 바로 등록되고, 예문을 넣으면 발음 듣기도 돼요.
      </p>
      {msg && <p className={`rounded-lg bg-surface-2 px-3 py-2 text-[12.5px] ${msg.ok ? "text-jade" : "text-seal"}`}>{msg.text}</p>}

      <section className="hsk-card p-4">
        <h3 className="text-[14px] font-bold text-ink">한 개씩 등록</h3>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <input aria-label="한자" placeholder="한자 (예: 躺平)" lang="zh" value={one.term} onChange={(e) => setOne({ ...one, term: e.target.value })} className={input} />
          <input aria-label="병음" placeholder="병음 (예: tǎng píng)" value={one.pinyin} onChange={(e) => setOne({ ...one, pinyin: e.target.value })} className={input} />
          <input aria-label="뜻" placeholder="뜻 (예: 경쟁을 포기하고 드러눕다)" value={one.meaning} onChange={(e) => setOne({ ...one, meaning: e.target.value })} className={`${input} sm:col-span-2`} />
          <input aria-label="예문" placeholder="예문 (중국어)" lang="zh" value={one.example} onChange={(e) => setOne({ ...one, example: e.target.value })} className={`${input} sm:col-span-2`} />
          <input aria-label="예문 병음" placeholder="예문 병음 (예: Wǒ yòu tǎngpíng le.)" value={one.example_pinyin} onChange={(e) => setOne({ ...one, example_pinyin: e.target.value })} className={`${input} sm:col-span-2`} />
          <input aria-label="예문 뜻" placeholder="예문 뜻 (한국어)" value={one.example_meaning} onChange={(e) => setOne({ ...one, example_meaning: e.target.value })} className={`${input} sm:col-span-2`} />
          <select aria-label="분야" value={one.category} onChange={(e) => setOne({ ...one, category: e.target.value })} className={input}>
            {CATS.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>
          <button type="button" disabled={busy || !one.term.trim() || !one.meaning.trim()} onClick={() => void add([one])} className="hsk-btn">
            등록
          </button>
        </div>
      </section>

      <section className="hsk-card p-4">
        <h3 className="text-[14px] font-bold text-ink">여러 개 한 번에 (붙여넣기)</h3>
        <p className="mt-0.5 text-[12px] text-muted">
          한 줄에 하나씩 <code className="rounded bg-surface-2 px-1">한자 | 병음 | 뜻 | 예문 | 분야 | 예문 병음 | 예문 뜻</code>(뒤 두 칸은 선택) — 엑셀에서 다섯 칸을 복사해 붙여도 돼요(탭 구분). 분야: 시사·경제·연예·문화·게임·밈
        </p>
        <textarea
          aria-label="여러 줄 붙여넣기"
          rows={5}
          value={bulk}
          onChange={(e) => setBulk(e.target.value)}
          placeholder={"内卷 | nèijuǎn | 과도한 내부 경쟁 | 现在学校里内卷太严重了。 | 시사 | Xiànzài xuéxiào lǐ nèijuǎn tài yánzhòng le. | 요즘 학교 안 경쟁이 너무 심하다.\n摆烂 | bǎilàn | 될 대로 되라며 손 놓다 | 考试前一天他直接摆烂了。 | 밈"}
          className={`${input} mt-2 font-mono text-[12.5px]`}
        />
        <button type="button" disabled={busy || !preview.length} onClick={() => void add(preview)} className="hsk-btn mt-2 w-full">
          {busy ? "등록하는 중…" : `${preview.length}개 등록`}
        </button>
      </section>

      <section>
        <h3 className="mb-2 text-[14px] font-bold text-ink">등록된 단어 {list ? `${list.length}개` : ""}</h3>
        {!list ? (
          <LoadState />
        ) : (
          <div className="overflow-x-auto rounded-xl2 border border-hairline bg-surface">
            <table className="w-full min-w-[640px] text-left text-[12.5px]">
              <thead className="bg-surface-2 text-muted">
                <tr>
                  {["한자", "병음", "뜻", "분야", "노출", "👍/👎", "상태"].map((h) => (
                    <th key={h} scope="col" className="whitespace-nowrap px-2.5 py-2 font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {list.map((w) => (
                  <tr key={w.id} className={`border-t border-hairline ${w.status === "dormant" ? "opacity-50" : ""}`}>
                    <td lang="zh" className="whitespace-nowrap px-2.5 py-1.5 font-cn-sans text-ink">
                      {w.term}
                    </td>
                    <td className="whitespace-nowrap px-2.5 py-1.5 text-bodytx">{w.pinyin}</td>
                    <td className="max-w-[220px] truncate px-2.5 py-1.5 text-bodytx">{w.meaning}</td>
                    <td className="whitespace-nowrap px-2.5 py-1.5 text-bodytx">{CATS.find((c) => c.key === w.category)?.label ?? w.category}</td>
                    <td className="px-2.5 py-1.5 tabular-nums text-bodytx">{w.impressions}</td>
                    <td className="whitespace-nowrap px-2.5 py-1.5 tabular-nums text-bodytx">
                      {w.likes}/{w.dislikes}
                    </td>
                    <td className="px-2.5 py-1.5">
                      <button type="button" onClick={() => void toggle(w)} className="hsk-chip">
                        {w.status === "active" ? "숨기기" : "다시 보이기"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
