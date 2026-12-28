"use client";

import { useRef } from "react";
import { storyPicture } from "@/lib/story";
import type { Log, State } from "@/lib/types";
import { messages } from "@/messages";
import { Icon, iconPath } from "./Icon";

/**
 * Opens the phone's share menu with a picture of one activity, for a WhatsApp status, a friend or a family group.
 * A website can't open the status screen itself. Browsers that can't share pictures open WhatsApp with the same words.
 */
export function ShareActivity({ state, log, small }: { state: State; log: Log; small?: boolean }) {
  const t = messages[state.lang];
  const busy = useRef(false);
  const name = log.note || t.activity[log.activity];

  function whatsAppLink() {
    const facts = [name, log.steps && t.steps(log.steps), log.minutes && t.minutes(log.minutes)].filter(Boolean).join(" · ");
    return `https://wa.me/?text=${encodeURIComponent(`${t.wellDone(state.name)}\n${facts}\n${location.origin}`)}`;
  }

  async function share() {
    if (busy.current) return;
    if (!navigator.canShare?.({ files: [new File([], "kadam.png", { type: "image/png" })] })) {
      window.open(whatsAppLink(), "_blank", "noopener");
      return;
    }
    busy.current = true;
    try {
      // Only the picture: with words beside it, some phones send the words and drop the picture.
      const picture = await storyPicture(log, state.name, state.lang, { activity: iconPath(log.activity), logo: iconPath("footprint") });
      await navigator.share({ files: [picture] });
    } catch (error) {
      if ((error as Error).name !== "AbortError") location.assign(whatsAppLink()); // AbortError: the person closed the menu
    } finally {
      busy.current = false;
    }
  }

  if (small) {
    return (
      <button className="share-icon" aria-label={`${t.share}, ${name}`} onClick={share}>
        <Icon name="share" size={28} />
      </button>
    );
  }
  return (
    <button className="quiet share with-icon" onClick={share}>
      <Icon name="share" size={28} />
      {t.share}
    </button>
  );
}
