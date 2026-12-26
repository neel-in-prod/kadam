"use client";

import { useRef } from "react";
import { closeScreen, openScreen } from "@/lib/navigation";
import type { Messages } from "@/messages";
import { Icon } from "./Icon";
import { DOUBLE_TAP_MS } from "./Today";

/** Explore opens on top of Home, so going to Home is the same as the phone's Back button. */
export function Tabs({ current, t }: { current: "today" | "explore"; t: Messages }) {
  const onHome = current === "today";
  // The screen before may have ended with a double tap on a button that was in the same place.
  const openedAt = useRef(Date.now());

  function go(change: () => void) {
    if (Date.now() - openedAt.current >= DOUBLE_TAP_MS) change();
  }

  return (
    <nav className="tabs">
      <button aria-current={onHome ? "page" : undefined} onClick={() => !onHome && go(closeScreen)}>
        <Icon name="home" size={32} />
        {t.today}
      </button>
      <button aria-current={onHome ? undefined : "page"} onClick={() => onHome && go(() => openScreen("explore"))}>
        <Icon name="video" size={32} />
        {t.explore}
      </button>
    </nav>
  );
}
