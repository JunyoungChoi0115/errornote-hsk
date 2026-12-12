"use client";

// HSK 3.0 쓰기 연습 — 시범 화면(/hsk30)과 문제 탭의 3.0 구성(쓰기 영역)이 함께 쓴다.
import { useEffect, useState, type ReactNode } from "react";
import { Seg } from "./ui";
import { WRITING_MIN, WRITING_MODELS, WRITING_QNO, WRITING_TASKS, type AppTask, type PicStory } from "./hsk30-writing";
import { WRITING_PICS } from "./hsk30-pics";
import { applyAll, checkEssay, type EssayIssue, type EssayResult } from "./essay-check";
import SentenceAnalysis, { loadDict } from "./SentenceAnalysis";
import { BAND_INFO, SAFE_LEN, scoreEssay5 } from "./essay-score";
import type { LevelDict } from "./sentence-analyze";

export type Lv = "5" | "6";

const TARGETS = WRITING_MIN;
const hanCount = (s: string) => (s.match(/[㐀-鿿]/g) ?? []).length;

/** 새 5·6급 쓰기 연습(공식 샘플 형식) + 자동 첨삭 + 작문 기록. part 로 처음 고를 부분(0=1부분, 1=2부분)을 정한다. */
export function WritingPractice({ lv, part = 0 }: { lv: Lv; part?: 0 | 1 }) {
  const [which, setWhich] = useState<0 | 1>(part);
  const [t, setT] = useState(0);
  const [text, setText] = useState("");
  const [hint, setHint] = useState(false);
  const [res, setRes] = useState<EssayResult | null>(null);
  const [checkedText, setCheckedText] = useState("");
  const [saveMsg, setSaveMsg] = useState("");
  const [logKey, setLogKey] = useState(0);
  const [showModel, setShowModel] = useState(false);
  const task = WRITING_TASKS[lv][which];
  const item = task.items[t % task.items.length];
  const target = TARGETS[lv][which];
  const model = WRITING_MODELS[typeof item === "string" ? item : "who" in item ? (item as PicStory).who : ""];
  const n = hanCount(text);
  const pct = Math.min(100, Math.round((n / target) * 100));
  const next = () => {
    setT((x) => (x + 1 + Math.floor(Math.random() * (task.items.length - 1))) % task.items.length);
    setHint(false);
    setShowModel(false);
    setRes(null);
    setSaveMsg("");
  };
  const runCheck = (src = text) => {
    const r = checkEssay(lv, which, item as PicStory | AppTask | string, src, target, task.tips);
    setRes(r);
    setCheckedText(src);
    setSaveMsg("");
    return r;
  };
  // 문장별 분석의 '급수 맞춤 추천' — 그 자리의 말이 그대로일 때만 바꾸고 다시 검사
  const applyWord = (index: number, from: string, to: string) => {
    if (checkedText !== text || text.slice(index, index + from.length) !== from) return;
    const nt = text.slice(0, index) + to + text.slice(index + from.length);
    setText(nt);
    runCheck(nt);
  };
  const fixOne = (iss: EssayIssue) => {
    if (iss.replace === undefined || checkedText !== text) return;
    if (text.slice(iss.index, iss.index + iss.text.length) !== iss.text) return;
    const nt = text.slice(0, iss.index) + iss.replace + text.slice(iss.index + iss.text.length);
    setText(nt);
    runCheck(nt);
  };
  const fixAll = () => {
    if (!res || checkedText !== text) return;
    let cur = text;
    let r = res;
    for (let k = 0; k < 3; k++) {
      const nt = applyAll(cur, r.issues);
      if (nt === cur) break;
      cur = nt;
      r = checkEssay(lv, which, item as PicStory | AppTask | string, cur, target, task.tips);
    }
    setText(cur);
    runCheck(cur);
  };
  const promptText = typeof item === "string" ? item : "who" in item ? `看图写故事 · ${(item as PicStory).who}：${(item as PicStory).p.map((x) => x[1]).join(" → ")}` : `${(item as AppTask).t} · ${(item as AppTask).s}`;
  const save = async () => {
    if (!text.trim()) return;
    const r = checkedText === text && res ? res : runCheck();
    setSaveMsg("저장 중…");
    try {
      const resp = await fetch("/api/hsk30/essays", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          level: Number(lv),
          part: which + 1,
          kind: task.kind,
          prompt: promptText,
          body: text,
          char_count: r.count,
          target,
          checks: r.checks,
          issues: r.issues.map(({ id, level, title, why, fix, text: tx, index, replace }) => ({ id, level, title, why, fix, text: tx, index, replace })),
          revised: applyAll(text, r.issues) !== text ? applyAll(text, r.issues) : null,
        }),
      });
      const j = (await resp.json().catch(() => ({}))) as { error?: string };
      if (!resp.ok) throw new Error(j.error || "저장하지 못했어요.");
      setSaveMsg("저장했어요. 아래 '내 작문·첨삭 기록'에서 다시 볼 수 있어요.");
      setLogKey((k) => k + 1);
    } catch (e) {
      setSaveMsg(e instanceof Error ? e.message : "저장하지 못했어요.");
    }
  };
  const stale = !!res && checkedText !== text;

  const prompt = <WritingPromptBody lv={lv} which={which} item={item} hint={hint} onHint={() => setHint(!hint)} />;

  return (
    <section aria-labelledby="h30-write" className="rounded-xl3 border border-hairline bg-surface p-4">
      <h2 id="h30-write" className="text-[16px] font-bold text-ink">
        새 {lv}급 쓰기 연습
      </h2>
      <p className="mt-1 text-[13px] text-bodytx">
        공식 샘플 형식이에요: 1부분 {WRITING_TASKS[lv][0].kind}({TARGETS[lv][0]}자 이상) · 2부분 {WRITING_TASKS[lv][1].kind}({TARGETS[lv][1]}자 이상).
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Seg
          label="부분"
          options={[
            { value: "0", label: `1부분 · ${TARGETS[lv][0]}자` },
            { value: "1", label: `2부분 · ${TARGETS[lv][1]}자` },
          ]}
          value={String(which) as "0" | "1"}
          onChange={(v) => {
            setWhich(v === "1" ? 1 : 0);
            setT(0);
            setHint(false);
            setShowModel(false);
            setRes(null);
            setSaveMsg("");
          }}
        />
        <button type="button" onClick={next} className="rounded-xl border border-line2 bg-surface-2 px-3 text-[13px] font-semibold text-bodytx hover:text-ink">
          다른 주제
        </button>
      </div>
      <p className="mt-3 text-[12px] font-bold text-seal">
        {which + 1}부분 · {task.kind} <span className="font-semibold text-muted">{task.ko}</span>
      </p>
      <div lang="zh" className="mt-2 rounded-xl2 bg-surface-2 px-3.5 py-3">
        <div className="flex items-baseline gap-3 border-b border-line2 pb-1.5">
          <b className="font-cn-sans text-[16px] tracking-[2px] text-ink">三、书 写</b>
          <span className="text-[13px] text-bodytx">第{which === 0 ? "一" : "二"}部分</span>
        </div>
        <p className="mb-1 mt-2 text-[14px] font-bold text-ink">第{WRITING_QNO[lv][which]}题</p>
        {prompt}
      </div>
      <label htmlFor="hsk30-writing" className="sr-only">
        작문
      </label>
      <textarea
        id="hsk30-writing"
        lang="zh"
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={7}
        placeholder="여기에 중국어로 써 보세요."
        className="mt-3 w-full rounded-xl2 border border-line2 bg-raise px-3 py-2.5 font-cn-sans text-[15px] text-ink outline-none focus:border-focus"
      />
      <div className="mt-2 flex items-center gap-3">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2" aria-hidden>
          <div className={`h-full rounded-full ${n >= target ? "bg-jade" : "bg-gold"}`} style={{ width: `${pct}%` }} />
        </div>
        <span className="text-[12.5px] font-semibold tabular-nums text-ink">
          {n} / {target}자{lv === "5" ? ` (권장 ${SAFE_LEN[which][0]}~${SAFE_LEN[which][1]})` : ""}
        </span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => runCheck()} disabled={!text.trim()} className="rounded-full bg-ink px-4 py-2 text-[13px] font-semibold text-surface disabled:opacity-40">
          {res && !stale ? "다시 검사" : "검사·첨삭하기"}
        </button>
        <button type="button" onClick={save} disabled={!text.trim()} className="rounded-full border border-line2 bg-raise px-4 py-2 text-[13px] font-semibold text-ink disabled:opacity-40">
          첨삭과 함께 저장
        </button>
        {saveMsg && <span className="self-center text-[12.5px] text-bodytx">{saveMsg}</span>}
      </div>
      {stale && <p className="mt-2 text-[12px] text-muted">글을 고쳤어요. &lsquo;다시 검사&rsquo;를 누르면 첨삭이 새로 나와요.</p>}
      <ul className="mt-3 space-y-1.5 text-[12.5px]">
        {(res && !stale ? res.checks : task.tips.map((tip) => ({ tip, ok: false, note: "" }))).map((c, i) => (
          <li key={i} className="flex gap-2">
            <span className={`w-4 flex-none font-bold ${!res || stale ? "text-muted" : c.ok ? "text-jade" : "text-seal"}`}>{!res || stale ? "☐" : c.ok ? "✓" : "✗"}</span>
            <span className="min-w-0">
              <span className="text-ink">{c.tip}</span>
              {c.note && <span className="block text-muted">{c.note}</span>}
            </span>
          </li>
        ))}
      </ul>
      {model && (
        <div className="mt-3">
          <button type="button" onClick={() => setShowModel(!showModel)} className="text-[12.5px] font-semibold text-muted hover:text-ink">
            {showModel ? "▾ 모범 답안 접기" : "▸ 모범 답안 보기 (먼저 써 본 뒤에 비교해 보세요)"}
          </button>
          {showModel && (
            <div className="mt-2 rounded-xl2 border border-line2 bg-raise p-3.5">
              <p lang="zh" className="whitespace-pre-wrap font-cn-sans text-[15px] leading-8 text-ink">{model.a}</p>
              <p className="mt-1 text-[11.5px] text-muted">{hanCount(model.a)}자</p>
              <p className="mt-2 text-[13px] leading-relaxed text-bodytx">{model.ko}</p>
              <p className="mt-3 text-[12px] font-bold text-muted">핵심 연결·어휘</p>
              <ul className="mt-1 flex flex-wrap gap-1.5">
                {model.w.map(([w, k]) => (
                  <li key={w} className="rounded-full bg-surface-2 px-2.5 py-1 text-[12.5px] text-ink">
                    <span lang="zh" className="font-cn-sans font-semibold">{w}</span> <span className="text-muted">{k}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
      {res && !stale && lv === "5" && <ScoreCard part={which} item={item} text={checkedText} res={res} />}
      {res && !stale && <EssayFeedback text={checkedText} res={res} target={target} onFix={fixOne} onFixAll={fixAll} />}
      {res && !stale && <SentenceAnalysis key={checkedText} text={checkedText} lv={lv} issues={res.issues} onApply={applyWord} />}
      <EssayLog key={`${lv}-${logKey}`} lv={lv} />
    </section>
  );
}

/** 쓰기 문제 본문(그림 4장·주제·응용문) — 연습 화면과 모의고사가 같이 쓴다 */
export function WritingPromptBody({ lv, which, item, hint, onHint }: { lv: Lv; which: 0 | 1; item: unknown; hint: boolean; onHint: () => void }) {
  if (typeof item === "string") {
    return <p className="font-cn-sans text-[15px] leading-relaxed text-ink">{item}</p>;
  } else if (item && typeof item === "object" && "who" in item) {
    const st = item as PicStory;
    return (
      <>
        <p className="font-cn-sans text-[15px] leading-relaxed text-ink">{WRITING_TASKS[lv][which].guide!.replace("{who}", st.who)}</p>
        <div className="mx-auto mt-3 grid max-w-[460px] grid-cols-2 gap-2.5">
          {st.p.map((x, j) => (
            <div key={j} className="relative aspect-[24/17] overflow-hidden rounded-sm border-[1.5px] border-[#555] bg-white">
              <span className="absolute left-1.5 top-0.5 text-[11px] font-bold text-[#555]">{j + 1}</span>
              {WRITING_PICS[st.who]?.[j] ? (
                // 직접 그린 정적 SVG(사용자 입력 아님)
                <div className="h-full w-full [&>svg]:h-full [&>svg]:w-full" aria-label={`${j + 1}번 그림`} dangerouslySetInnerHTML={{ __html: WRITING_PICS[st.who][j] }} />
              ) : (
                <span className="flex h-full items-center justify-center text-[32px]" aria-hidden>
                  {x[0]}
                </span>
              )}
            </div>
          ))}
        </div>
        <button type="button" onClick={onHint} className="mt-2 text-[12.5px] font-semibold text-muted hover:text-ink">
          {hint ? "▾ 장면 힌트 접기" : "▸ 장면 힌트 보기"}
        </button>
        {hint && (
          <ol className="mt-1 list-decimal pl-5 font-cn-sans text-[13px] leading-7 text-bodytx">
            {st.p.map((x, j) => (
              <li key={j}>{x[1]}</li>
            ))}
          </ol>
        )}
      </>
    );
  } else {
    const ap = item as AppTask;
    return (
      <>
        <p className="font-cn-sans text-[15px] leading-relaxed text-ink">
          {ap.s}请根据要求，写一则{ap.t}，字数不少于150字。
        </p>
        <ul className="mt-2 list-disc pl-5 font-cn-sans text-[14px] leading-7 text-ink">
          {ap.r.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </>
    );
  }

}

/** 시험지 머리('三、书写 第一部分 第71题')를 포함한 쓰기 문제 */
export function WritingPaper({ lv, which, item }: { lv: Lv; which: 0 | 1; item: unknown }) {
  const [hint, setHint] = useState(false);
  return (
    <div lang="zh" className="rounded-xl2 bg-surface-2 px-3.5 py-3">
      <div className="flex items-baseline gap-3 border-b border-line2 pb-1.5">
        <b className="font-cn-sans text-[16px] tracking-[2px] text-ink">三、书 写</b>
        <span className="text-[13px] text-bodytx">第{which === 0 ? "一" : "二"}部分</span>
      </div>
      <p className="mb-1 mt-2 text-[14px] font-bold text-ink">第{WRITING_QNO[lv][which]}题</p>
      <WritingPromptBody lv={lv} which={which} item={item} hint={hint} onHint={() => setHint(!hint)} />
    </div>
  );
}

/** 5급 예상 점수 — 4대 채점 기준(각 25점) */
export function ScoreCard({ part, item, text, res }: { part: 0 | 1; item: unknown; text: string; res: EssayResult }) {
  const [dict, setDict] = useState<LevelDict | null>(null);
  useEffect(() => {
    let on = true;
    loadDict()
      .then((d) => on && setDict(d))
      .catch(() => {});
    return () => {
      on = false;
    };
  }, []);
  const sc = scoreEssay5(part, item, text, res, dict);
  const band = BAND_INFO[sc.band];
  return (
    <div className="mt-4 rounded-xl2 border border-line2 bg-raise p-3.5">
      <div className="flex flex-wrap items-baseline gap-2">
        <p className="text-[12px] font-bold text-muted">예상 점수 (5급 채점 기준)</p>
        <b className="text-[22px] tabular-nums text-ink">{sc.total}</b>
        <span className="text-[13px] text-muted">/ 100</span>
        <span className={`rounded-full px-2.5 py-1 text-[12px] font-semibold text-ink ${sc.band === "상" ? "bg-jade/20" : sc.band === "중" ? "bg-gold/30" : "bg-seal-soft"}`}>{band.t}</span>
      </div>
      <p className="mt-1 text-[12.5px] text-bodytx">{band.d}</p>
      <ul className="mt-3 space-y-3">
        {sc.axes.map((a) => (
          <li key={a.key}>
            <div className="flex items-center gap-2 text-[13px]">
              <b className="w-[150px] flex-none text-ink">{a.name}</b>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2" aria-hidden>
                <div className={`h-full rounded-full ${a.score >= 20 ? "bg-jade" : a.score >= 15 ? "bg-gold" : "bg-seal"}`} style={{ width: `${(a.score / a.max) * 100}%` }} />
              </div>
              <span className="w-12 flex-none text-right font-semibold tabular-nums text-ink">
                {a.score}/{a.max}
              </span>
            </div>
            <ul className="mt-1 space-y-0.5 pl-1 text-[12.5px] text-bodytx">
              {a.notes.map((n) => (
                <li key={n}>· {n}</li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[12px] font-bold text-muted">실전 감점 방지 체크</p>
      <ul className="mt-1 space-y-1 text-[12.5px]">
        {sc.checklist.map((c) => (
          <li key={c.text} className="flex gap-2">
            <span className={`w-4 flex-none font-bold ${c.ok ? "text-jade" : "text-seal"}`}>{c.ok ? "✓" : "✗"}</span>
            <span className="text-ink">{c.text}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[11.5px] leading-relaxed text-muted">
        규칙으로 어림한 점수예요(각 25점: 내용 · 언어 · 구조 · 분량·표기). 실제 채점과 다를 수 있으니 &lsquo;어디서 깎일지&rsquo; 보는 용도로 쓰세요.
        {sc.vocabPending ? " 어휘 수준은 단어표를 불러오는 중이에요." : ""}
      </p>
    </div>
  );
}

/** 글 위에 의심 부분을 표시(번호) */
function Marked({ text, issues }: { text: string; issues: EssayIssue[] }) {
  const parts: ReactNode[] = [];
  let at = 0;
  issues.forEach((iss, k) => {
    if (iss.index < at || text.slice(iss.index, iss.index + iss.text.length) !== iss.text) return;
    if (iss.index > at) parts.push(text.slice(at, iss.index));
    parts.push(
      <mark key={k} className={`rounded px-0.5 ${iss.level === "error" ? "bg-seal-soft text-ink underline decoration-seal decoration-wavy" : "bg-gold/25 text-ink"}`}>
        {iss.text}
        <sup className="ml-0.5 font-sans text-[10px] font-bold text-seal">{k + 1}</sup>
      </mark>,
    );
    at = iss.index + iss.text.length;
  });
  parts.push(text.slice(at));
  return <p className="whitespace-pre-wrap font-cn-sans text-[15px] leading-8 text-ink">{parts}</p>;
}

export function EssayFeedback({ text, res, target, onFix, onFixAll }: { text: string; res: EssayResult; target: number; onFix?: (i: EssayIssue) => void; onFixAll?: () => void }) {
  const okN = res.checks.filter((c) => c.ok).length;
  const fixable = res.issues.filter((i) => i.replace !== undefined).length;
  return (
    <div className="mt-4 rounded-xl2 border border-line2 bg-raise p-3.5">
      <div className="flex flex-wrap gap-1.5 text-[12px] font-semibold">
        <span className={`rounded-full px-2.5 py-1 ${res.enough ? "bg-jade/20 text-ink" : "bg-seal-soft text-ink"}`}>
          분량 {res.count}/{target}자 {res.enough ? "✓" : "부족"}
        </span>
        <span className="rounded-full bg-surface-2 px-2.5 py-1 text-ink">형식 규칙 {okN}/{res.checks.length}</span>
        <span className="rounded-full bg-surface-2 px-2.5 py-1 text-ink">
          고칠 곳 {res.issues.length} (오류 {res.issues.filter((i) => i.level === "error").length})
        </span>
      </div>
      <p className="mt-3 text-[12px] font-bold text-muted">첨삭 (밑줄: 오류 · 노란색: 어색함)</p>
      <div className="mt-1 rounded-lg bg-surface px-3 py-2" lang="zh">
        <Marked text={text} issues={res.issues} />
      </div>
      {res.issues.length === 0 ? (
        <p className="mt-3 text-[13px] text-bodytx">규칙으로 찾을 수 있는 문법·표현 문제는 없어요. 규칙에 없는 오류는 못 잡으니, 위 형식 점검도 함께 확인해 주세요.</p>
      ) : (
        <>
          <ol className="mt-3 space-y-2.5">
            {res.issues.map((iss, k) => (
              <li key={k} className="rounded-lg border border-hairline bg-surface px-3 py-2.5 text-[13px]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-bold text-seal">{k + 1}</span>
                  <span className={`rounded px-1.5 py-0.5 text-[10.5px] font-bold ${iss.level === "error" ? "bg-seal-soft text-ink" : "bg-gold/25 text-ink"}`}>{iss.level === "error" ? "오류" : "어색함"}</span>
                  <b className="text-ink">{iss.title}</b>
                </div>
                <p className="mt-1 text-bodytx">
                  <span lang="zh" className="font-cn-sans text-ink line-through decoration-seal/60">{iss.text}</span>
                  {iss.replace !== undefined && (
                    <>
                      {" → "}
                      <span lang="zh" className="font-cn-sans font-semibold text-jade-dark">{iss.replace || "(삭제)"}</span>
                    </>
                  )}
                </p>
                <p className="mt-1 text-muted">
                  {iss.why} <span className="text-bodytx">고치는 법: {iss.fix}</span>
                </p>
                {iss.replace !== undefined && onFix && (
                  <button type="button" onClick={() => onFix(iss)} className="mt-1.5 rounded-full border border-line2 px-3 py-1 text-[12px] font-semibold text-ink hover:border-focus">
                    이렇게 고치기
                  </button>
                )}
              </li>
            ))}
          </ol>
          {fixable > 1 && onFixAll && (
            <button type="button" onClick={onFixAll} className="mt-3 rounded-full bg-jade px-4 py-2 text-[13px] font-semibold text-white">
              바로 고칠 수 있는 {fixable}곳 모두 고치기
            </button>
          )}
        </>
      )}
      <p className="mt-3 text-[11.5px] leading-relaxed text-muted">무료 규칙 기반 첨삭이라 &lsquo;의심&rsquo;으로 보여 줘요. 규칙에 없는 오류는 잡지 못해요.</p>
    </div>
  );
}

interface SavedEssay {
  id: string;
  level: number;
  part: number;
  kind: string;
  prompt: string;
  body: string;
  char_count: number;
  target: number;
  checks: { tip: string; ok: boolean; note: string }[];
  issues: EssayIssue[];
  revised: string | null;
  created_at: string;
}

function EssayLog({ lv }: { lv: Lv }) {
  const [items, setItems] = useState<SavedEssay[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const [arm, setArm] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    fetch("/api/hsk30/essays", { cache: "no-store" })
      .then((r) => r.json().then((j) => ({ ok: r.ok, j })))
      .then(({ ok, j }) => {
        if (!alive) return;
        if (!ok) setErr((j as { error?: string }).error || "기록을 불러오지 못했어요.");
        else setItems(((j as { items?: SavedEssay[] }).items ?? []).filter((x) => String(x.level) === lv));
      })
      .catch(() => alive && setErr("기록을 불러오지 못했어요."));
    return () => {
      alive = false;
    };
  }, [lv]);
  const del = async (id: string) => {
    if (arm !== id) {
      setArm(id);
      return;
    }
    const r = await fetch(`/api/hsk30/essays?id=${id}`, { method: "DELETE" });
    if (r.ok) setItems((xs) => (xs ?? []).filter((x) => x.id !== id));
    setArm(null);
  };
  return (
    <div className="mt-5 border-t border-hairline pt-4">
      <h3 className="text-[14px] font-bold text-ink">내 작문·첨삭 기록 ({lv}급)</h3>
      {err && <p className="mt-2 text-[12.5px] text-seal">{err}</p>}
      {!err && !items && <p className="mt-2 text-[12.5px] text-muted">불러오는 중…</p>}
      {items && items.length === 0 && <p className="mt-2 text-[12.5px] text-muted">아직 저장한 작문이 없어요. 쓰고 나서 &lsquo;첨삭과 함께 저장&rsquo;을 눌러 보세요.</p>}
      <ul className="mt-2 space-y-2">
        {(items ?? []).map((x) => {
          const isOpen = open === x.id;
          return (
            <li key={x.id} className="rounded-lg border border-hairline bg-raise">
              <button type="button" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : x.id)} className="flex w-full flex-wrap items-center gap-2 px-3 py-2.5 text-left text-[12.5px]">
                <span className="font-semibold text-ink">{new Date(x.created_at).toLocaleDateString("ko-KR", { month: "numeric", day: "numeric" })}</span>
                <span className="text-bodytx">
                  {x.part}부분 · {x.kind}
                </span>
                <span className="ml-auto tabular-nums text-muted">
                  {x.char_count}/{x.target}자 · 규칙 {x.checks.filter((c) => c.ok).length}/{x.checks.length} · 고칠 곳 {x.issues.length}
                </span>
              </button>
              {isOpen && (
                <div className="space-y-2 px-3 pb-3 text-[13px]">
                  <p lang="zh" className="font-cn-sans text-[12.5px] text-muted">
                    {x.prompt}
                  </p>
                  <div className="rounded-lg bg-surface px-3 py-2" lang="zh">
                    <Marked text={x.body} issues={x.issues} />
                  </div>
                  {x.issues.length > 0 && (
                    <ol className="list-decimal space-y-1 pl-5 text-bodytx">
                      {x.issues.map((i, k) => (
                        <li key={k}>
                          <b className="text-ink">{i.title}</b> <span lang="zh" className="font-cn-sans">{i.text}</span>
                          {i.replace !== undefined && <span lang="zh" className="font-cn-sans text-jade-dark"> → {i.replace || "(삭제)"}</span>}
                        </li>
                      ))}
                    </ol>
                  )}
                  {x.revised && (
                    <div>
                      <p className="text-[12px] font-bold text-muted">첨삭 반영본</p>
                      <p lang="zh" className="whitespace-pre-wrap font-cn-sans text-[14px] leading-7 text-ink">
                        {x.revised}
                      </p>
                    </div>
                  )}
                  <ul className="space-y-0.5 text-[12px]">
                    {x.checks.map((c, k) => (
                      <li key={k}>
                        <span className={c.ok ? "text-jade" : "text-seal"}>{c.ok ? "✓" : "✗"}</span> {c.tip}
                      </li>
                    ))}
                  </ul>
                  <button type="button" onClick={() => del(x.id)} className="text-[12px] font-semibold text-muted underline">
                    {arm === x.id ? "한 번 더 누르면 지워요" : "이 기록 지우기"}
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
