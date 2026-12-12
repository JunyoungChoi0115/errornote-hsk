"use client";

// 문제 탭의 'HSK 3.0 시험지 구성' — 급수 → 영역 → 파트로 골라 푼다. ('HSK 3.0 (시범)'이 보이는 사람에게만)
import { useMemo, useState } from "react";
import { PARTS30, SEC30_KO, type PartKey, type Section30 } from "@/lib/hsk-practice/exam30";
import { mock30Minutes, mock30Writes, partPool, PER_GROUP, usableCount, WRITE_MIN30 } from "@/lib/hsk-practice/exam30-quiz";
import type { QuestionBank } from "@/lib/hsk-practice/types";
import { WRITING_MIN, WRITING_TASKS } from "./hsk30-writing";
import { Seg } from "./ui";

type Lv = "5" | "6";
const COUNTS = ["10", "20", "40"] as const;

export default function Exam30Picker({
  bank,
  onStart,
  onWrite,
  onMock,
  lv: lvProp,
}: {
  bank: QuestionBank;
  onStart: (part: PartKey, n: number, withNear: boolean) => void;
  onWrite: (lv: Lv, part: 0 | 1) => void;
  /** n 없으면 정식 모의고사 */
  onMock: (lv: Lv, n?: number) => void;
  /** 바깥에서 급수를 정하면 이 화면의 급수 고르기는 숨긴다 */
  lv?: Lv;
}) {
  const [lvOwn, setLv] = useState<Lv>("5");
  const lv = lvProp ?? lvOwn;
  const [sec, setSec] = useState<Section30 | "mock">("listen");
  const [qn, setQn] = useState<(typeof COUNTS)[number]>("10");
  const [withNear, setWithNear] = useState(false);

  const parts = PARTS30.filter((p) => p.lv === Number(lv) && p.sec === sec);
  const pools = useMemo(() => {
    const m = new Map<PartKey, { fit: number; near: number }>();
    PARTS30.forEach((p) => {
      if (p.sec === "write") return;
      const pp = partPool(bank, p.key);
      m.set(p.key, { fit: usableCount(pp.fit, PER_GROUP[p.key]), near: pp.near.length });
    });
    return m;
  }, [bank]);
  const lvN = lv === "6" ? 6 : 5;
  const fullMin = mock30Minutes(lvN, undefined, [0, 1]);
  /** 미니에 들어가는 쓰기 수(실제 비율) */
  const miniW = (n: number) => mock30Writes(n, () => 0).length;
  const miniWrite = (n: number) => (miniW(n) ? ` + 쓰기 ${miniW(n)}` : "");
  const miniMin = (n: number) => {
    const m = mock30Minutes(lvN, n, []);
    const lr = m.listen + m.read;
    if (miniW(n) === 0) return `${lr}`;
    if (miniW(n) === 2) return `${lr + WRITE_MIN30[lvN][0] + WRITE_MIN30[lvN][1]}`;
    return `${lr + WRITE_MIN30[lvN][0]}~${lr + WRITE_MIN30[lvN][1]}`;
  };
  const secTotal = (s: Section30) =>
    PARTS30.filter((p) => p.lv === Number(lv) && p.sec === s).reduce((a, p) => a + p.count, 0);

  return (
    <section aria-labelledby="h30-pick" className="rounded-xl3 border border-hairline bg-surface p-4 md:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="h30-pick" className="flex items-center gap-2 text-[15px] font-extrabold text-ink">
          <span aria-hidden>📝</span> HSK 3.0 시험지 구성으로 풀기
        </h2>
        {!lvProp && <Seg
          label="급수"
          options={[
            { value: "5", label: "새 5급" },
            { value: "6", label: "새 6급" },
          ]}
          value={lv}
          onChange={setLv}
        />}
      </div>
      <p className="mt-1 text-[12.5px] leading-relaxed text-bodytx">
        2025년 12월 공식 샘플의 시험지 순서예요. 영역과 부분(第几部分)을 골라 그 형식만 연습해요. 같은 녹음·지문에 딸린 문제는 번호 순서대로 함께 나와요.
      </p>

      <div role="tablist" aria-label="영역" className="mt-3 grid grid-cols-4 gap-1 rounded-xl2 bg-surface-2 p-1">
        {(["listen", "read", "write"] as const).map((s) => (
          <button
            key={s}
            type="button"
            role="tab"
            aria-selected={sec === s}
            onClick={() => setSec(s)}
            className={`rounded-lg px-1 py-1.5 text-[13px] font-bold transition-colors ${sec === s ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink"}`}
          >
            {SEC30_KO[s]} <span className="font-medium text-muted">{secTotal(s)}</span>
          </button>
        ))}
        <button
          type="button"
          role="tab"
          aria-selected={sec === "mock"}
          onClick={() => setSec("mock")}
          className={`rounded-lg px-1 py-1.5 text-[13px] font-bold transition-colors ${sec === "mock" ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink"}`}
        >
          모의고사
        </button>
      </div>

      {sec === "mock" && (
        <div className="mt-3 space-y-2">
          <button
            type="button"
            onClick={() => onMock(lv)}
            className="card-pop block w-full rounded-xl2 border border-hairline bg-surface p-3 text-left hover:border-seal"
          >
            <span className="block text-[14px] font-semibold text-ink">
              정식 모의고사 · 듣기 {secTotal("listen")} + 독해 {secTotal("read")} + 쓰기 2
            </span>
            <span className="block text-[12px] leading-snug text-bodytx">
              실제 시험 순서·시간 그대로: 듣기 {fullMin.listen}분 → 독해 {fullMin.read}분 → 쓰기 {fullMin.write}분 (총 {fullMin.listen + fullMin.read + fullMin.write}분). 영역 시간이 끝나면 다음 영역으로 넘어가요.
            </span>
          </button>
          <div className="grid grid-cols-3 gap-2">
            {[15, 30, 45].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => onMock(lv, n)}
                className="card-pop rounded-xl2 border border-hairline bg-surface p-3 text-left hover:border-seal"
              >
                <span className="block text-[14px] font-semibold text-ink">미니 {n}</span>
                <span className="block text-[11.5px] leading-snug text-muted">
                  모든 부분에서 비율대로 약 {n}문항{miniWrite(n)}
                  <br />약 {miniMin(n)}분
                </span>
              </button>
            ))}
          </div>
          <p className="text-[11.5px] leading-relaxed text-muted">
            문항 비율은 실제 시험(듣기·독해 각 부분 문항 수, 쓰기는 72문항 중 2문항)과 같게 뽑아요. 시간은 공개된 3.0 시험 구성 기준이고, 미니는 문항 수만큼 줄여요. 쓰기는 제출한 뒤 자동 첨삭이 나와요.
          </p>
        </div>
      )}

      {(sec === "listen" || sec === "read") && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Seg label="문항 수" options={COUNTS.map((c) => ({ value: c, label: `${c}문항` }))} value={qn} onChange={setQn} />
          <label className="flex items-center gap-1.5 text-[12.5px] text-bodytx">
            <input type="checkbox" checked={withNear} onChange={(e) => setWithNear(e.target.checked)} />
            옛 형식 연습 문항도 섞기
          </label>
        </div>
      )}

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {parts.map((p) => {
          if (p.sec === "write") {
            const no = (p.no - 1) as 0 | 1;
            const task = WRITING_TASKS[lv][no];
            return (
              <button
                key={p.key}
                type="button"
                onClick={() => onWrite(lv, no)}
                className="card-pop rounded-xl2 border border-hairline bg-surface p-3 text-left hover:border-seal"
              >
                <span className="block text-[11.5px] font-bold text-seal">
                  第{p.no === 1 ? "一" : "二"}部分 · {p.nums[0]}번
                </span>
                <span className="block text-[14px] font-semibold text-ink">{p.name}</span>
                <span className="block text-[12px] leading-snug text-bodytx">
                  {WRITING_MIN[lv][no]}자 이상 · {task.kind}
                </span>
                <span className="block text-[11.5px] text-muted">주제 {task.items.length}개 · 자동 첨삭 · 기록 저장</span>
              </button>
            );
          }
          const c = pools.get(p.key) ?? { fit: 0, near: 0 };
          const n = c.fit + (withNear ? c.near : 0);
          return (
            <button
              key={p.key}
              type="button"
              disabled={!n}
              onClick={() => onStart(p.key, Number(qn), withNear)}
              className="card-pop rounded-xl2 border border-hairline bg-surface p-3 text-left hover:border-seal disabled:opacity-45"
            >
              <span className="block text-[11.5px] font-bold text-seal">
                第{"一二三"[p.no - 1]}部分 · {p.nums[0]}–{p.nums[1]}번 ({p.count}문항)
              </span>
              <span className="block text-[14px] font-semibold text-ink">{p.name}</span>
              <span className="block text-[12px] leading-snug text-bodytx">{p.desc}</span>
              <span className="block text-[11.5px] text-muted">
                {n ? `${c.fit}문항${withNear && c.near ? ` + 연습용 ${c.near}` : ""}` : "아직 문항 없음"}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
