"use client";

import { useEffect, useMemo, useState } from "react";

// 신조어 예문 원어민 확인 설문 — 중국어 화면(한국어 보조). 로그인 없이 누구나.
// 예문마다 자연스러움 1~5점 + 쓰는 자리 + (선택) 수정 제안, 예문이 없거나 부족하면 직접 예문 제안.
// 답은 이 기기에 임시 저장해 두었다가 '提交'를 누르면 서버로 보낸다.

type Cand = { id: string; sentence: string; src: string | null; n: number };
type Word = { word: string; pinyin: string | null; gloss: string | null; cands: Cand[] };
type Ans = { score?: number; register?: string; fix?: string };

const REGS: { id: string; zh: string; ko: string }[] = [
  { id: "chat", zh: "只在聊天/评论里", ko: "채팅·댓글만" },
  { id: "talk", zh: "日常说话也行", ko: "일상 대화 OK" },
  { id: "formal", zh: "新闻/正式场合也行", ko: "기사·공식 OK" },
  { id: "none", zh: "不太会这么用", ko: "잘 안 씀" },
];
const SCORE_ZH = ["", "很别扭", "有点怪", "还行", "自然", "非常地道"];
const DRAFT = "en-trend-survey-draft-v1";
const CID = "en-trend-survey-cid";

function load<T>(k: string, fb: T): T {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : fb;
  } catch {
    return fb;
  }
}
function save(k: string, v: unknown) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* 저장 불가 환경 — 그냥 진행 */
  }
}

export default function TrendSurvey() {
  const [data, setData] = useState<{ batch: number; words: Word[] } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [rater, setRater] = useState("");
  const [ans, setAns] = useState<Record<string, Ans>>({});
  const [prop, setProp] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  useEffect(() => {
    const d = load<{ rater?: string; ans?: Record<string, Ans>; prop?: Record<string, string> }>(DRAFT, {});
    setRater(d.rater ?? "");
    setAns(d.ans ?? {});
    setProp(d.prop ?? {});
    fetch("/api/trend-survey", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setData)
      .catch(() => setErr("加载失败，请稍后刷新。/ 불러오지 못했어요."));
  }, []);
  useEffect(() => save(DRAFT, { rater, ans, prop }), [rater, ans, prop]);

  const all = useMemo(() => (data?.words ?? []).flatMap((w) => w.cands), [data]);
  const rated = all.filter((c) => ans[c.id]?.score).length;
  const proposed = Object.values(prop).filter((s) => s.trim().length >= 2).length;

  const set = (id: string, patch: Ans) => setAns((a) => ({ ...a, [id]: { ...a[id], ...patch } }));

  const submit = async () => {
    if (!data) return;
    setBusy(true);
    setErr(null);
    let cid = load<string>(CID, "");
    if (!cid) {
      cid = (crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`).replace(/[^0-9a-z-]/gi, "");
      save(CID, cid);
    }
    try {
      const r = await fetch("/api/trend-survey", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: cid,
          rater,
          batch: data.batch,
          answers: all.filter((c) => ans[c.id]?.score).map((c) => ({ id: c.id, ...ans[c.id] })),
          proposals: Object.entries(prop)
            .filter(([, s]) => s.trim().length >= 2)
            .map(([word, sentence]) => ({ word, sentence })),
        }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error();
      setProp({});
      setDone(`已提交 ${j.saved} 条评价${j.proposed ? `、${j.proposed} 条新例句` : ""}，谢谢！/ 제출했어요. 감사합니다!`);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setErr("提交失败，请再试一次。/ 제출하지 못했어요. 다시 눌러 주세요.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4 px-4 py-6">
      <header className="space-y-2">
        <p className="text-[12px] font-bold uppercase tracking-wide text-seal">今日热词 · 母语者例句确认{data ? ` · 第 ${data.batch} 批` : ""}</p>
        <h1 lang="zh" className="font-cn text-[22px] font-bold text-ink">这些新词例句，你觉得自然吗？</h1>
        <p lang="zh" className="font-cn text-[14px] leading-relaxed text-bodytx">
          我们在给韩国学生做中文学习网站。下面的例句来自新闻和网络文章，请以母语者的感觉打分：1 分=很别扭，5 分=非常地道，并选一下这个词一般在什么场合用。觉得能改得更自然，可以写修改建议；没有例句的词，欢迎补充一句你平时会说的话。不想评的可以跳过。
        </p>
        <p className="text-[12.5px] text-muted">
          한국 학생용 중국어 학습 사이트의 신조어 예문을 원어민이 확인하는 설문이에요. 예문마다 자연스러움(1~5)과 쓰는 자리를 골라 주세요. 답은 제출 전까지 이 기기에 임시 저장돼요.
        </p>
        <label className="flex flex-wrap items-center gap-2 text-[13px] text-bodytx">
          <span lang="zh" className="font-cn">昵称（可不填）</span>
          <input id="rater" value={rater} onChange={(e) => setRater(e.target.value.slice(0, 40))} className="rounded-lg border border-line2 bg-surface px-2 py-1 text-[13px]" placeholder="例如：小王" />
        </label>
        {done && <p className="rounded-lg bg-jade/15 p-2.5 text-[13px] font-semibold text-jade">{done}</p>}
        {err && <p className="text-[13px] font-semibold text-seal">{err}</p>}
      </header>

      {!data && !err && <p className="text-[13px] text-muted">加载中… / 불러오는 중…</p>}

      <ol className="space-y-3">
        {data?.words.map((w, i) => (
          <li key={w.word} className="hsk-card space-y-2 p-4">
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-[12px] tabular-nums text-muted">{i + 1}.</span>
              <span lang="zh" className="font-cn text-[19px] font-bold text-ink">
                {w.word}
              </span>
              {w.pinyin && <span className="text-[12.5px] text-bodytx">{w.pinyin}</span>}
              {w.gloss && <span className="text-[12px] text-muted">· {w.gloss}</span>}
            </div>
            {w.cands.map((c) => {
              const a = ans[c.id] ?? {};
              return (
                <div key={c.id} className="space-y-1.5 rounded-xl2 border border-hairline bg-surface p-3">
                  <p lang="zh" className="font-cn text-[15px] leading-relaxed text-ink">
                    {c.sentence}
                  </p>
                  {c.src && (
                    <a href={c.src} target="_blank" rel="noreferrer" className="block truncate text-[11px] text-muted underline">
                      来源 {c.src.replace(/^https?:\/\/(www\.|m\.)?/, "").split("/")[0]}
                    </a>
                  )}
                  <div className="flex flex-wrap items-center gap-1" role="group" aria-label="自然度">
                    <span lang="zh" className="mr-1 font-cn text-[12px] text-bodytx">自然吗</span>
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button
                        key={s}
                        type="button"
                        aria-pressed={a.score === s}
                        title={SCORE_ZH[s]}
                        onClick={() => set(c.id, { score: s })}
                        className={`h-8 min-w-8 rounded-lg px-2 text-[13px] font-bold transition-transform active:scale-95 ${a.score === s ? "bg-seal text-white" : "border border-line2 bg-surface text-bodytx"}`}
                      >
                        {s}
                      </button>
                    ))}
                    {a.score && <span className="ml-1 font-cn text-[12px] text-seal">{SCORE_ZH[a.score]}</span>}
                  </div>
                  <div className="flex flex-wrap gap-1" role="group" aria-label="使用场合">
                    {REGS.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        aria-pressed={a.register === r.id}
                        onClick={() => set(c.id, { register: a.register === r.id ? undefined : r.id })}
                        className={`rounded-full px-2.5 py-1 text-[12px] ${a.register === r.id ? "bg-ink text-surface" : "border border-line2 bg-surface text-bodytx"}`}
                      >
                        <span lang="zh" className="font-cn">{r.zh}</span>
                        <span className="ml-1 text-[10.5px] opacity-70">{r.ko}</span>
                      </button>
                    ))}
                  </div>
                  <input
                    id={`fix-${c.id}`}
                    value={a.fix ?? ""}
                    onChange={(e) => set(c.id, { fix: e.target.value.slice(0, 300) })}
                    placeholder="修改建议（可不填）/ 더 자연스러운 문장"
                    lang="zh"
                    className="w-full rounded-lg border border-line2 bg-surface px-2 py-1.5 font-cn text-[13.5px]"
                  />
                </div>
              );
            })}
            <label className="block">
              <span lang="zh" className="font-cn text-[12px] text-bodytx">
                {w.cands.length ? "补充一句你平时会说的例句（可不填）" : "这个词还没有例句，请帮忙写一句你平时会说的话"}
              </span>
              <input
                id={`prop-${i}`}
                value={prop[w.word] ?? ""}
                onChange={(e) => setProp((p) => ({ ...p, [w.word]: e.target.value.slice(0, 300) }))}
                lang="zh"
                className="mt-1 w-full rounded-lg border border-dashed border-line2 bg-surface px-2 py-1.5 font-cn text-[13.5px]"
              />
            </label>
          </li>
        ))}
      </ol>

      {data && (
        <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center gap-2 border-t border-hairline bg-ivory/95 px-4 py-3 backdrop-blur" style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom, 0px))" }}>
          <p className="min-w-0 flex-1 text-[12.5px] text-bodytx">
            <span lang="zh" className="font-cn">已评价 {rated}/{all.length} 句</span>
            {proposed > 0 && <span lang="zh" className="font-cn"> · 新例句 {proposed}</span>}
          </p>
          <button type="button" onClick={() => void submit()} disabled={busy || (!rated && !proposed)} className="hsk-btn disabled:opacity-50">
            {busy ? "提交中…" : "提交 / 제출"}
          </button>
        </div>
      )}
    </div>
  );
}
