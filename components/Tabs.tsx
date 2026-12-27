"use client";

import { useRef } from "react";
import { useNews } from "@/lib/communityClient";
import { closeScreen, openScreen, replaceScreen } from "@/lib/navigation";
import type { Messages } from "@/messages";
import { Icon } from "./Icon";
import { DOUBLE_TAP_MS } from "./Today";

const TABS = [
  { id: "today", icon: "home" },
  { id: "community", icon: "community" },
  { id: "explore", icon: "video" },
] as const;
type Tab = (typeof TABS)[number]["id"];

/** Pictures only. Screen readers hear the names. The others open on top of Home, so Back always returns there. */
export function Tabs({ current, t }: { current: Tab; t: Messages }) {
  const news = useNews();
  // The screen before may have ended with a double tap on a button that was in the same place.
  const openedAt = useRef(Date.now());

  function go(tab: Tab) {
    if (tab === current || Date.now() - openedAt.current < DOUBLE_TAP_MS) return;
    if (tab === "today") closeScreen();
    else if (current === "today") openScreen(tab);
    else replaceScreen(tab);
  }

  return (
    <nav className="tabs">
      {TABS.map(({ id, icon }) => {
        const isNew = id === "community" && news;
        return (
          <button key={id} aria-label={isNew ? `${t[id]}, ${t.news}` : t[id]} aria-current={id === current ? "page" : undefined} onClick={() => go(id)}>
            <Icon name={icon} size={40} />
            {isNew && <span className="dot" />}
          </button>
        );
      })}
    </nav>
  );
}
