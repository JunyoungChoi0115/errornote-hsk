"use client";

import { Link } from "@/i18n/routing";
import ChineseAvatar from "./ChineseAvatar";
import { useAvatar } from "./use-avatar";

/** 상단 바의 작은 아바타 — 학습·문제 풀이 중에도 살짝 움직인다. 누르면 꾸미기(뽑기) 화면 */
export default function HeaderAvatar() {
  const { state } = useAvatar();
  return (
    <Link href="/gacha" aria-label="내 아바타 꾸미기" className="shrink-0 overflow-hidden rounded-xl border border-hairline bg-surface">
      <ChineseAvatar looks={state?.looks ?? {}} size={34} title="내 아바타" />
    </Link>
  );
}
