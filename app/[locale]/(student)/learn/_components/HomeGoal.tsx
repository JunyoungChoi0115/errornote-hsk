"use client";
import SideSlot from "@/components/student/SideSlot";
import GoalCard from "./GoalCard";

// 오늘의 목표 — PC·태블릿은 왼쪽 메뉴 바로 아래(세로형), 휴대폰·모바일 보기는 홈 본문 자리.
export default function HomeGoal({ streakDays, gems }: { streakDays: number; gems: number }) {
  return <SideSlot>{(inSide) => <GoalCard streakDays={streakDays} gems={gems} compact={inSide} />}</SideSlot>;
}
