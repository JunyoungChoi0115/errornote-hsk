"use client";
import { useState } from "react";
import { ArrowRight, Target } from "lucide-react";
import { useRouter } from "@/i18n/routing";
import { useTx } from "@/lib/ui-i18n";
import {
  HSK_AREAS,
  HSK_GRADING_MODES,
  HSK_LEVELS,
  HSK_MODES,
  HSK_SESSION_TYPES,
} from "@/lib/hsk";
import type {
  HskArea,
  HskGradingMode,
  HskLevel,
  HskMode,
  HskSessionType,
} from "@/types";

// 실전 HSK 입장 카드 (docs/dashboard-features.md §1 · A-1/2/3 개편)
// 계층 선택(칩): 급수 → 영역(듣기 신규) → 모드 → (문제풀이 시) 연습/실전 → (연습 시) 채점방식.
// 입장 시 모든 선택값을 /hsk/session 으로 전달(A-4). card-pop hover 는 내부 칩/버튼만(바깥 큰 카드는 제외 — 정신없음) + a11y(E).
const chip =
  "card-pop rounded-lg py-2 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue/50 focus-visible:ring-offset-1 focus-visible:ring-offset-blue-soft";
const chipOn = "bg-blue text-white";
const chipOff = "bg-surface text-blue-dark border border-blue/25 hover:bg-surface/70";
// 선택지 문구 다국어 (lib/hsk.ts 의 한국어 라벨을 값 기준으로 덮어쓴다)
const OPT: Record<string, [string, string, string]> = {
  listening: ["듣기", "Listening", "听力"],
  reading: ["독해", "Reading", "阅读"],
  writing: ["쓰기", "Writing", "书写"],
  speaking: ["말하기", "Speaking", "口语"],
  practice: ["문제 풀이", "Practice", "做题"],
  "practice.d": ["실전처럼 계속 풀기", "Keep solving like the real test", "像真题一样持续练习"],
  concept: ["개념 학습", "Concepts", "概念学习"],
  "concept.d": ["틀린 유형을 이론과 함께", "Learn weak types with theory", "结合理论学习错题类型"],
  drill: ["연습 모드", "Practice mode", "练习模式"],
  "drill.d": ["제한시간 없이 편하게", "No time limit", "不限时，轻松做"],
  exam: ["실전 모드", "Exam mode", "实战模式"],
  "exam.d": ["제한시간·자동제출", "Timed · auto-submit", "限时·自动提交"],
  immediate: ["즉시 채점", "Instant grading", "即时判分"],
  "immediate.d": ["문항마다 바로 정답", "Answer after each question", "每题立即显示答案"],
  batch: ["모아서 채점", "Grade at the end", "最后统一判分"],
  "batch.d": ["다 풀고 성적표", "Score report at the end", "做完后看成绩单"],
};

const groupLabel = "mb-2 text-[10px] font-bold uppercase tracking-wider text-blue";

export default function HskEntryCard({
  chapterId = 1,
}: {
  chapterId?: number | string;
}) {
  const router = useRouter();
  const tx = useTx();
  const lab = (k: string, fb: string) => (OPT[k] ? tx(...OPT[k]) : fb);
  // 온보딩 목표 급수 프리필 자리 — 데이터 연동 전까지 4급 기본.
  const [level, setLevel] = useState<HskLevel>(4);
  const [area, setArea] = useState<HskArea>("writing"); // 쓰기 = 킬러 영역, 기본 강조
  const [mode, setMode] = useState<HskMode>("practice");
  const [sessionType, setSessionType] = useState<HskSessionType>("drill");
  const [gradingMode, setGradingMode] = useState<HskGradingMode>("immediate");
  // 말하기(곧) 출시 알림 신청 상태.
  const [speakingRequested, setSpeakingRequested] = useState(false);
  const [requesting, setRequesting] = useState(false);

  function enter() {
    // 듣기는 개념 미지원 → 방어적으로 문제풀이로 강제(UI 가드가 이미 막지만 이중 안전).
    const effectiveMode: HskMode = area === "listening" && mode === "concept" ? "practice" : mode;
    const q = new URLSearchParams({
      level: String(level),
      area,
      hskMode: effectiveMode,
      chapter: String(chapterId),
    });
    if (effectiveMode === "practice") {
      q.set("sessionType", sessionType);
      if (sessionType === "drill") q.set("gradingMode", gradingMode);
    }
    router.push(`/hsk/session?${q.toString()}`);
  }

  // 말하기 영역은 아직 비활성 — 클릭 시 출시 알림 대기자 신청.
  async function requestSpeaking() {
    if (requesting || speakingRequested) return;
    setRequesting(true);
    setSpeakingRequested(true); // 낙관적
    try {
      await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feature: "hsk_speaking" }),
      });
    } catch {
      /* 실패해도 UX 흐름은 유지 */
    } finally {
      setRequesting(false);
    }
  }

  return (
    <div className="flex flex-col overflow-hidden rounded-xl2 border border-blue bg-surface">
      {/* 헤더 — A-1: "AI 무한생성" 배지 제거 */}
      <div className="flex items-center gap-2.5 px-4 py-3.5">
        <Target size={20} className="text-blue" aria-hidden />
        <span className="text-[17px] font-semibold text-blue-dark">{tx("실전 HSK", "HSK practice", "HSK 实战")}</span>
      </div>
      <div className="h-[3px] bg-blue" aria-hidden />

      {/* 본문 */}
      <div className="flex flex-1 flex-col gap-4 bg-blue-soft p-4">
        {/* 급수 */}
        <div>
          <div className={groupLabel}>{tx("급수", "Level", "级别")}</div>
          <div className="grid grid-cols-4 gap-2" role="group" aria-label={tx("급수 선택", "Choose level", "选择级别")}>
            {HSK_LEVELS.map((lv) => (
              <button
                key={lv}
                type="button"
                onClick={() => setLevel(lv)}
                aria-pressed={level === lv}
                className={`${chip} ${level === lv ? chipOn : chipOff}`}
              >
                {lv}
              </button>
            ))}
          </div>
        </div>

        {/* 영역 — 듣기/독해/쓰기/말하기(곧) */}
        <div>
          <div className={groupLabel}>{tx("영역", "Section", "题型")}</div>
          <div className="grid grid-cols-4 gap-2" role="group" aria-label={tx("영역 선택", "Choose section", "选择题型")}>
            {HSK_AREAS.map((a) =>
              a.disabled ? (
                <button
                  key={a.value}
                  type="button"
                  onClick={requestSpeaking}
                  disabled={requesting}
                  aria-pressed={speakingRequested}
                  aria-label={
                    speakingRequested
                      ? tx("말하기 — 출시 알림 신청 완료", "Speaking — you'll be notified", "口语 — 已申请上线通知")
                      : tx("말하기 — 곧 출시, 클릭 시 알림 신청", "Speaking — coming soon, tap to get notified", "口语 — 即将上线，点击申请通知")
                  }
                  title={speakingRequested ? tx("신청 완료", "Requested", "已申请") : tx("출시 알림 신청", "Notify me", "申请上线通知")}
                  className={`rounded-lg py-2 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue/50 inline-flex items-center justify-center gap-1 border border-dashed border-blue/30 text-muted ${
                    speakingRequested ? "bg-blue-soft" : "bg-surface/50 hover:bg-surface"
                  }`}
                >
                  {lab(a.value, a.label)}
                  <span className="rounded-full bg-blue/10 px-1 text-[9px] font-bold text-blue">
                    {tx("곧", "soon", "即将")}
                  </span>
                </button>
              ) : (
                <button
                  key={a.value}
                  type="button"
                  onClick={() => {
                    setArea(a.value);
                    // 듣기는 개념 학습 미지원(전용 오디오 생성 라우트만 존재) → 문제풀이로 되돌림.
                    if (a.value === "listening" && mode === "concept") setMode("practice");
                  }}
                  aria-pressed={area === a.value}
                  className={`${chip} ${area === a.value ? chipOn : chipOff}`}
                >
                  {lab(a.value, a.label)}
                </button>
              ),
            )}
          </div>
          <div className="mt-1.5 text-[11px] text-blue/70">
            {speakingRequested
              ? tx("✓ 신청 완료! 말하기 출시되면 알려드릴게요", "✓ Done! We'll tell you when Speaking launches", "✓ 申请成功！口语上线后会通知你")
              : tx("말하기를 누르면 출시 알림을 신청할 수 있어요", "Tap Speaking to get a launch alert", "点击口语即可申请上线通知")}
          </div>
        </div>

        {/* 모드 — 문제 풀이 / 개념 학습 (듣기는 개념 미지원) */}
        <div>
          <div className={groupLabel}>{tx("모드", "Mode", "模式")}</div>
          <div className="grid grid-cols-2 gap-2" role="group" aria-label={tx("모드 선택", "Choose mode", "选择模式")}>
            {HSK_MODES.map((m) => {
              const disabled = m.value === "concept" && area === "listening";
              return (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => setMode(m.value)}
                  disabled={disabled}
                  aria-pressed={mode === m.value}
                  title={disabled ? tx("듣기는 문제풀이만 지원해요", "Listening supports practice only", "听力仅支持做题") : lab(`${m.value}.d`, m.desc)}
                  className={`${chip} ${mode === m.value ? chipOn : chipOff} ${
                    disabled ? "cursor-not-allowed opacity-40 hover:bg-surface" : ""
                  }`}
                >
                  {lab(m.value, m.label)}
                </button>
              );
            })}
          </div>
          {area === "listening" && (
            <div className="mt-1.5 text-[11px] text-blue/70">{tx("듣기는 문제풀이만 제공돼요", "Listening is practice only", "听力仅提供做题")}</div>
          )}
        </div>

        {/* 문제 풀이 → 연습/실전 */}
        {mode === "practice" && (
          <div>
            <div className={groupLabel}>{tx("연습 · 실전", "Practice · Exam", "练习 · 实战")}</div>
            <div className="grid grid-cols-2 gap-2" role="group" aria-label={tx("연습 또는 실전 선택", "Practice or exam", "选择练习或实战")}>
              {HSK_SESSION_TYPES.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  onClick={() => setSessionType(s.value)}
                  aria-pressed={sessionType === s.value}
                  title={lab(`${s.value}.d`, s.desc)}
                  className={`${chip} ${sessionType === s.value ? chipOn : chipOff}`}
                >
                  {lab(s.value, s.label)}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 연습 → 채점 방식 (실전은 모아서 강제라 숨김, A-5) */}
        {mode === "practice" && sessionType === "drill" && (
          <div>
            <div className={groupLabel}>{tx("채점 방식", "Grading", "判分方式")}</div>
            <div className="grid grid-cols-2 gap-2" role="group" aria-label={tx("채점 방식 선택", "Choose grading", "选择判分方式")}>
              {HSK_GRADING_MODES.map((g) => (
                <button
                  key={g.value}
                  type="button"
                  onClick={() => setGradingMode(g.value)}
                  aria-pressed={gradingMode === g.value}
                  title={lab(`${g.value}.d`, g.desc)}
                  className={`${chip} ${gradingMode === g.value ? chipOn : chipOff}`}
                >
                  {lab(g.value, g.label)}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 입장 — A-2: 문구 변경 */}
        <button
          type="button"
          onClick={enter}
          className="mt-auto flex min-h-12 w-full items-center justify-center gap-2 rounded-lg border border-blue bg-gradient-to-b from-white to-blue-soft text-sm font-semibold text-blue transition-transform hover:-translate-y-0.5 hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-blue/60 focus-visible:ring-offset-2 focus-visible:ring-offset-blue-soft"
        >
          {tx("우리 함께 고득점 노려볼까요!", "Let's aim for a high score!", "一起冲刺高分吧！")}
          <ArrowRight size={16} aria-hidden />
        </button>
      </div>
    </div>
  );
}
