"use client";

import { useSyncExternalStore } from "react";
import { todayInIndia } from "./streak";
import type { State } from "./types";

const KEY = "kadam.v2";
const listeners = new Set<() => void>();
let cachedText: string | null = null;
let cachedState: State | null = null;

export function read(): State | null {
  const text = localStorage.getItem(KEY);
  if (text !== cachedText) {
    cachedText = text;
    cachedState = text ? ({ goal: 10, ...JSON.parse(text) } as State) : null; // setup didn't always ask for a goal
  }
  return cachedState;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function save(state: State) {
  localStorage.setItem(KEY, JSON.stringify(state));
  listeners.forEach((l) => l());
}

/** Applies a change to the latest saved state, so quick taps never overwrite each other. */
export function update(change: (state: State) => Partial<State>) {
  const state = read();
  if (state) save({ ...state, ...change(state) });
}

/** Unfinished setup answers, kept so a reload doesn't lose them. */
export type Draft = Pick<State, "lang" | "name" | "activities"> & { goal?: number };
const DRAFT_KEY = "kadam.draft";

export function readDraft(): Draft {
  const text = localStorage.getItem(DRAFT_KEY);
  return text ? (JSON.parse(text) as Draft) : { lang: "en", name: "", activities: [] };
}

export function saveDraft(draft: Draft) {
  localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
}

export function clearDraft() {
  localStorage.removeItem(DRAFT_KEY);
}

const GREETED_KEY = "kadam.greeted";

/** True the first time it's called each day. */
export function greetOnce(today: string): boolean {
  if (localStorage.getItem(GREETED_KEY) === today) return false;
  localStorage.setItem(GREETED_KEY, today);
  return true;
}

/** undefined while loading, null before setup. */
export function useKadam(): State | null | undefined {
  return useSyncExternalStore<State | null | undefined>(subscribe, read, () => undefined);
}

function subscribeToDay(listener: () => void) {
  const timer = setInterval(listener, 30_000);
  document.addEventListener("visibilitychange", listener);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", listener);
  };
}

/** Moves to the new day when the app stays open past midnight. */
export function useToday(): string {
  return useSyncExternalStore(subscribeToDay, () => todayInIndia(), () => "");
}
