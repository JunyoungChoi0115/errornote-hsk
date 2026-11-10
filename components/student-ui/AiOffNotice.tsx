import { Link } from "@/i18n/routing";

// 무료 모드(AI 키 없음) 안내 — AI 가 필요한 화면에서 버튼 대신 보여 주고, 무료로 할 수 있는 학습으로 안내한다.
const ALTERNATIVES = [
  { href: "/errors", label: "📕 HSK 오답 다시 풀기" },
  { href: "/hsk-practice", label: "✏️ HSK 유형별 문제" },
  { href: "/learn", label: "🔥 今日热词 카드" },
  { href: "/grammar", label: "📘 문법 노트" },
];

export default function AiOffNotice({ title }: { title: string }) {
  return (
    <section className="space-y-4">
      <h1 className="text-lg font-bold text-ink">{title}</h1>
      <div className="hsk-card p-5">
        <p className="text-[14px] font-semibold text-ink">🔌 이 기능은 AI가 필요해서 지금은 꺼져 있어요 (무료 모드)</p>
        <p className="mt-1 text-[13px] leading-relaxed text-bodytx">
          운영자가 AI 키를 연결하면 자동으로 다시 켜져요. 그동안 아래 학습은 모두 무료로 쓸 수 있어요.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {ALTERNATIVES.map((a) => (
            <Link key={a.href} href={a.href} className="hsk-chip">
              {a.label}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
