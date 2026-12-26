"use client";

import { useEffect, useState } from "react";
import { GUIDES, type Guide } from "@/lib/guides";
import { openScreen } from "@/lib/navigation";
import type { State } from "@/lib/types";
import { messages } from "@/messages";
import { Heading } from "./Heading";
import { Icon } from "./Icon";
import { Tabs } from "./Tabs";

/** The video opened last, so coming back from it returns to its card and not to the top. */
let opened: Guide["id"] | undefined;

/** Guided videos to follow along with. */
export function Explore({ state }: { state: State }) {
  const [returnTo] = useState(opened);
  const [kind, setKind] = useState<Guide["activity"]>(GUIDES.find((g) => g.id === returnTo)?.activity ?? "yoga");
  const t = messages[state.lang];

  useEffect(() => {
    opened = undefined;
    if (returnTo) document.getElementById(returnTo)?.focus();
  }, [returnTo]);

  function open(id: Guide["id"]) {
    opened = id;
    openScreen(id);
  }

  return (
    <main className="screen">
      <div>
        <Heading>{t.explore}</Heading>
        <p>{t.exploreHint}</p>
      </div>
      <div className="switch">
        {(["yoga", "exercise"] as const).map((k) => (
          <button key={k} aria-pressed={kind === k} onClick={() => setKind(k)}>
            <Icon name={k} size={32} />
            {t.activity[k]}
          </button>
        ))}
      </div>
      <div className="grid">
        {GUIDES.filter((guide) => guide.activity === kind).map((guide) => (
          <button key={guide.id} id={guide.id} className="guide-card" onClick={() => open(guide.id)}>
            <img src={`/guides/${guide.id}/poster.jpg`} alt="" width={720} height={720} loading="lazy" />
            <span className="guide-words">
              {guide.name[state.lang]}
              <small>
                {t.minutes(guide.minutes)}
                <Icon name="video" size={32} />
              </small>
            </span>
          </button>
        ))}
      </div>
      <Tabs current="explore" t={t} />
    </main>
  );
}
