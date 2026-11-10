import { ClipboardList } from "lucide-react";
import { Link } from "@/i18n/routing";
import { createServerClient } from "@/lib/supabase";
import { listAssignmentsForStudent } from "@/lib/assignments";
import DailyWritingDue from "@/components/hsk-practice/DailyWritingDue";
import { getLocale } from "next-intl/server";
import { txFor, type Tx } from "@/lib/ui-i18n";

// 홈 맨 위 — "해야 할 과제": 글쓰기 과제 + 교수님이 배포한 HSK 문제 과제 중 아직 안 낸 것을 마감 순으로.

interface DueItem {
  key: string;
  title: string;
  kind: string;
  sub: string;
  due: string | null;
  href: string;
}

async function loadDue(userId: string, tx: Tx): Promise<DueItem[]> {
  const supabase = createServerClient();
  const [writing, hskSets, hskSubs] = await Promise.all([
    listAssignmentsForStudent(userId).catch(() => []),
    supabase
      .from("hsk_assignments")
      .select("id, title, question_ids, due_date, classes(name)")
      .limit(50)
      .then((r) => r.data ?? []),
    supabase
      .from("hsk_assignment_submissions")
      .select("assignment_id")
      .eq("student_id", userId)
      .then((r) => r.data ?? []),
  ]);
  const done = new Set(hskSubs.map((s) => s.assignment_id as string));
  type HskRow = { id: string; title: string; question_ids: string[]; due_date: string | null; classes: { name: string } | null };

  const items: DueItem[] = [
    ...writing
      .filter((w) => !w.submitted)
      .map((w) => ({
        key: `w:${w.assignment.id}`,
        title: w.assignment.title,
        kind: tx("글쓰기", "Writing", "写作"),
        sub: tx("작문 제출", "Essay submission", "提交作文"),
        due: w.assignment.due_date,
        href: `/assignments/${w.assignment.id}`,
      })),
    ...(hskSets as unknown as HskRow[])
      .filter((a) => !done.has(a.id))
      .map((a) => ({
        key: `h:${a.id}`,
        title: a.title,
        kind: "HSK",
        sub: `${a.classes?.name ?? tx("수업", "Class", "课程")} · ${tx(`${a.question_ids.length}문항`, `${a.question_ids.length} questions`, `${a.question_ids.length} 题`)}`,
        due: a.due_date,
        href: `/assignments/hsk/${a.id}`,
      })),
  ];
  // 마감 있는 것(가까운 순) → 마감 없는 것
  return items.sort((x, y) => {
    if (x.due && y.due) return Date.parse(x.due) - Date.parse(y.due);
    if (x.due) return -1;
    if (y.due) return 1;
    return 0;
  });
}

function dueBadge(iso: string | null, tx: Tx): { text: string; tone: string } {
  if (!iso) return { text: tx("마감 없음", "No due date", "无截止"), tone: "bg-surface-2 text-muted" };
  const ms = Date.parse(iso) - Date.now();
  if (ms < 0) return { text: tx("마감 지남", "Overdue", "已过期"), tone: "bg-seal-soft text-seal" };
  const days = Math.floor(ms / 86_400_000);
  if (days === 0) return { text: tx("오늘 마감", "Due today", "今天截止"), tone: "bg-seal text-white" };
  return { text: `D-${days}`, tone: days <= 2 ? "bg-seal-soft text-seal" : "bg-gold/15 text-ink" };
}

const fmt = (iso: string, locale: string) =>
  new Date(iso).toLocaleString(locale === "ko" ? "ko-KR" : locale === "en" ? "en-US" : locale, { timeZone: "Asia/Seoul", month: "numeric", day: "numeric", weekday: "short", hour: "2-digit", minute: "2-digit" });

export default async function DueAssignmentsCard({ userId }: { userId: string }) {
  const locale = await getLocale();
  const tx = txFor(locale);
  const items = await loadDue(userId, tx).catch(() => [] as DueItem[]);

  return (
    <section className="hsk-card accent p-4" aria-labelledby="due-title">
      <div className="flex items-center gap-2">
        <ClipboardList size={18} className="text-seal" aria-hidden />
        <h2 id="due-title" className="text-base font-bold text-ink">
          {tx("해야 할 과제", "To do", "待办作业")} {items.length > 0 && <span className="text-seal">{items.length}</span>}
        </h2>
        <Link href="/assignments" className="ml-auto text-[12.5px] font-semibold text-bodytx hover:text-ink">
          {tx("전체 보기 →", "See all →", "查看全部 →")}
        </Link>
      </div>

      <ul className="mt-3 space-y-2">
        {/* 오늘의 작문 — 날마다 하는 스스로 과제(완료 여부는 이 기기에 저장) */}
        <li>
          <DailyWritingDue />
        </li>
        {items.slice(0, 5).map((it) => {
          const b = dueBadge(it.due, tx);
          return (
            <li key={it.key}>
              <Link
                href={it.href}
                className="flex items-center gap-3 rounded-xl2 border border-hairline bg-raise px-3 py-2.5 hover:border-seal"
              >
                <span className={`shrink-0 rounded-md px-2 py-1 text-[11.5px] font-bold ${b.tone}`}>{b.text}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-semibold text-ink">{it.title}</span>
                  <span className="block truncate text-[12px] text-muted">
                    {it.kind} · {it.sub}
                    {it.due && ` · ${tx(`${fmt(it.due, locale)}까지`, `due ${fmt(it.due, locale)}`, `${fmt(it.due, locale)} 截止`)}`}
                  </span>
                </span>
                <span className="text-[12.5px] font-semibold text-seal">{tx("하기 →", "Start →", "去完成 →")}</span>
              </Link>
            </li>
          );
        })}
        {items.length > 5 && (
          <li className="text-center text-[12px] text-muted">{tx(`외 ${items.length - 5}개 — 전체 보기에서 확인하세요`, `+${items.length - 5} more — see all`, `还有 ${items.length - 5} 个 — 请在全部中查看`)}</li>
        )}
        {items.length === 0 && <li className="text-[13px] text-bodytx">{tx("교수님이 낸 과제는 지금 없어요. 🎉", "No assignments from your professor right now. 🎉", "目前没有老师布置的作业。🎉")}</li>}
      </ul>
    </section>
  );
}
