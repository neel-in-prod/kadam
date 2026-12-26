"use client";

import { useSyncExternalStore } from "react";
import type { Guide } from "./guides";

export type Screen = "" | "settings" | "yesterday" | "explore" | Guide["id"];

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

export function closeScreen() {
  window.history.back();
}
