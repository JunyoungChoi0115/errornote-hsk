import { ClipboardList, Users } from "lucide-react";
import { MiniCard } from "@/components/student-ui";
import { Link } from "@/i18n/routing";
import type { LearnHomeData } from "./learnData";
import { useLocale } from "next-intl";
import { txFor } from "@/lib/ui-i18n";

// 카드 전체를 탭 영역으로. 포커스 링은 래퍼 Link에 (스펙 §7 접근성).
const linkCls =
  "block rounded-xl3 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue/60 focus-visible:ring-offset-2 focus-visible:ring-offset-ivory";

/**
 * 미니 2-up — 과제(terra·D-3) / 동료 리뷰(jade·+XP). 스펙 §5.
 * Terracotta는 마감 경고 배지에만 (화면의 5% 이하, 스펙 §2).
 * 빈 상태는 막다른 길로 두지 않고 액션을 유도한다(C-1):
 *   과제 없음 → 오늘의 학습, 리뷰 없음 → 내 오류 복습.
 */
export default function MiniGrid({
  tasks,
}: {
  tasks: LearnHomeData["tasks"];
  /** 예전엔 과제 없을 때 오늘의 학습으로 보냈다 — 지금은 항상 과제 목록으로 */
  chapterId?: number | string;
}) {
  const tx = txFor(useLocale());
  const noAssignment = tasks.assignmentDueInDays === null;
  const noReviews = tasks.peerReviewCount === 0;

  return (
    <div className="grid grid-cols-2 gap-3">
      <Link
        href="/assignments"
        className={linkCls}
        aria-label={tx("과제 보기", "View assignments", "查看作业")}
      >
        <MiniCard
          icon={<ClipboardList size={20} aria-hidden />}
          title={tx("과제", "Assignments", "作业")}
          desc={noAssignment ? tx("과제 목록 보기 →", "See all →", "查看作业列表 →") : tasks.assignmentTitle}
          badge={
            tasks.assignmentDueInDays !== null
              ? `D-${tasks.assignmentDueInDays}`
              : undefined
          }
          badgeTone="terra"
        />
      </Link>
      <Link
        href={noReviews ? "/errors" : "/peer-review"}
        className={linkCls}
        aria-label={noReviews ? tx("리뷰할 글 없음 — 내 오류 복습하기", "No reviews — review my errors", "没有要评价的文章 — 复习我的错误") : tx("동료 리뷰 하기", "Do peer reviews", "进行同伴互评")}
      >
        <MiniCard
          icon={<Users size={20} aria-hidden />}
          title={tx("동료 리뷰", "Peer review", "同伴互评")}
          desc={noReviews ? tx("내 오류 복습하기 →", "Review my errors →", "复习我的错误 →") : tasks.peerReviewDesc}
          badge={tasks.peerReviewCount > 0 ? tx(`${tasks.peerReviewCount}건`, `${tasks.peerReviewCount}`, `${tasks.peerReviewCount} 篇`) : undefined}
          badgeTone="jade"
        />
      </Link>
    </div>
  );
}
