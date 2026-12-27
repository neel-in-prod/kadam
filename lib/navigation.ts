"use client";

import { useSyncExternalStore } from "react";
import type { Guide } from "./guides";

export type Screen = "" | "settings" | "yesterday" | "explore" | "community" | "leaderboard" | "new-group" | `group=${string}` | Guide["id"];

function subscribe(listener: () => void) {
  window.addEventListener("popstate", listener);
  return () => window.removeEventListener("popstate", listener);
}

/** Each screen is a browser history entry, so the phone's Back button returns to Home. */
export function useScreen(): Screen {
  return useSyncExternalStore(subscribe, () => window.location.hash.slice(1) as Screen, () => "");
}

export function openScreen(screen: Screen) {
  window.history.pushState(null, "", `#${screen}`);
  window.dispatchEvent(new PopStateEvent("popstate", { state: window.history.state }));
}

/** Goes to another screen without adding a step to the phone's Back button. */
export function replaceScreen(screen: Screen) {
  window.history.replaceState(null, "", `#${screen}`);
  window.dispatchEvent(new PopStateEvent("popstate", { state: window.history.state }));
}

/** Opens a shared link, #join=token. Home and Community are put behind it, so Back stays inside Kadam. */
export function followInvite() {
  const token = window.location.hash.match(/^#join=([\w-]+)$/)?.[1];
  if (!token) return;
  replaceScreen("");
  openScreen("community");
  openScreen(`group=${token}`);
}

export function closeScreen() {
  window.history.back();
}
