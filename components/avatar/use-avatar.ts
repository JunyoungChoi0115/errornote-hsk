"use client";

import { useCallback, useEffect, useState } from "react";
import type { AvatarGender, AvatarLooks, AvatarSlot } from "./ChineseAvatar";

export interface CostumeItem {
  code: string;
  slot: AvatarSlot;
  name_ko: string;
  name_zh: string;
  rarity: "common" | "rare" | "epic";
  icon: string;
  owned: boolean;
}
export interface AvatarState {
  items: CostumeItem[];
  looks: AvatarLooks;
  coins: number;
}

// 여러 곳(헤더·뽑기 화면)이 같은 상태를 쓰도록 한 번만 불러오고, 바뀌면 이벤트로 알린다
let cache: AvatarState | null = null;
let pending: Promise<AvatarState | null> | null = null;

function fetchState(): Promise<AvatarState | null> {
  if (!pending) {
    pending = fetch("/api/avatar", { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<AvatarState>) : null))
      .then((s) => {
        if (s) cache = s;
        return s;
      })
      .catch(() => null)
      .finally(() => {
        pending = null;
      });
  }
  return pending;
}

export function publishAvatar(next: AvatarState) {
  cache = next;
  window.dispatchEvent(new Event("avatar-state"));
}

export function useAvatar() {
  const [state, setState] = useState<AvatarState | null>(cache);
  useEffect(() => {
    const sync = () => setState(cache);
    window.addEventListener("avatar-state", sync);
    if (!cache) void fetchState().then((s) => s && setState(s));
    return () => window.removeEventListener("avatar-state", sync);
  }, []);
  const reload = useCallback(async () => {
    cache = null;
    const s = await fetchState();
    if (s) publishAvatar(s);
  }, []);
  return { state, reload };
}

export async function wear(slot: AvatarSlot, code: string | null): Promise<AvatarLooks | null> {
  const r = await fetch("/api/avatar", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ slot, code }),
  });
  if (!r.ok) return null;
  const j = (await r.json()) as { looks: AvatarLooks };
  if (cache) publishAvatar({ ...cache, looks: j.looks });
  return j.looks;
}

/** 성별·머리 모양·머리 색 바꾸기 (뽑기 없이 누구나) */
async function patch(body: Record<string, string | null>, local: AvatarLooks): Promise<boolean> {
  if (cache) publishAvatar({ ...cache, looks: { ...cache.looks, ...local } }); // 바로 반영
  const r = await fetch("/api/avatar", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return r.ok;
}
export const setGender = (gender: AvatarGender) => patch({ gender }, { gender });
export const setHair = (hair: string | null) => patch({ hair }, { hair });
export const setHairColor = (hairColor: string | null) => patch({ hairColor }, { hairColor });
export const setTop = (top: string | null) => patch({ top }, { top });
