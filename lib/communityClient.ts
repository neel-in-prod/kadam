"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Problem, Profile, Ranked } from "./community";
import { minutesOn, ringDays, streakEnds, streakStatus } from "./streak";
import type { State } from "./types";

/** "offline" is when the server couldn't be reached at all. */
export type Trouble = Problem | "offline";

/** Calls Kadam's server. With `data` it sends it, otherwise it only reads. */
export async function call<T>(path: string, data?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/${path}`, {
      signal: AbortSignal.timeout(15_000),
      ...(data instanceof FormData
        ? { method: "POST", body: data }
        : data !== undefined && { method: "POST", body: JSON.stringify(data), headers: { "Content-Type": "application/json" } }),
    });
  } catch {
    throw "offline" satisfies Trouble;
  }
  const json = await response.json().catch(() => ({}));
  if (!response.ok) throw (json.problem ?? "server") as Trouble;
  return json as T;
}

export const profileOf = (state: State, today: string): Profile => ({
  name: state.name, lang: state.lang, goal: state.goal, minutes: minutesOn(state.logs, today), date: today,
  streak: streakStatus(ringDays(state), today).streak, streakEnds: streakEnds(ringDays(state), today),
});

/** Loads something now, and again every few seconds while the app is on screen. */
export function useLive<T>(load: () => Promise<T>, every: number) {
  const [data, setData] = useState<T>();
  const [trouble, setTrouble] = useState<Trouble>();
  const latest = useRef(0);

  const refresh = useCallback(async () => {
    const mine = ++latest.current;
    try {
      const fresh = await load();
      if (mine !== latest.current) return; // a newer request has started
      setData(fresh);
      setTrouble(undefined);
    } catch (error) {
      if (mine === latest.current) setTrouble(error as Trouble);
    }
  }, [load]);

  useEffect(() => {
    const visible = () => document.visibilityState === "visible" && void refresh();
    visible();
    const timer = setInterval(visible, every);
    document.addEventListener("visibilitychange", visible);
    return () => {
      latest.current++;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [refresh, every]);

  return { data, trouble, refresh };
}

// The dot on the Community tab

const KEY = "kadam.inGroup";
let news = false;
const listeners = new Set<() => void>();

export function setNews(value: boolean) {
  news = value;
  listeners.forEach((l) => l());
}

export const useNews = () =>
  useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), () => news, () => false);

/** From here on, this phone tells its groups about today's minutes and the streak. Until then, nothing leaves it. */
export const joinedGroups = () => localStorage.setItem(KEY, "1");
const usesGroups = () => localStorage.getItem(KEY) !== null;

/** Everyone in this person's groups, ranked. Empty, without asking the server, for someone who never used groups. */
export const loadLeaderboard = async (state: State, today: string): Promise<Ranked[]> =>
  usesGroups() ? call("leaderboard", { profile: profileOf(state, today) }) : [];

/** Keeps the member list right while someone uses the rest of Kadam, and checks for anything new. */
export function useGroupSync(state: State | null | undefined, today: string) {
  const profile = state && today ? JSON.stringify(profileOf(state, today)) : "";
  useEffect(() => {
    if (!profile) return;
    async function sync() {
      if (document.visibilityState !== "visible" || !usesGroups()) return;
      try {
        const status = await call<{ inGroup: boolean; news: boolean }>("me", { profile: JSON.parse(profile) });
        if (!status.inGroup) localStorage.removeItem(KEY);
        setNews(status.news);
      } catch (error) {
        if (error === "gone") localStorage.removeItem(KEY); // the hidden ID was cleared
      }
    }
    const soon = setTimeout(sync, 500); // so typing a name in Settings sends one request
    const timer = setInterval(sync, 60_000);
    document.addEventListener("visibilitychange", sync);
    return () => {
      clearTimeout(soon);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [profile]);
}
