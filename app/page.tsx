"use client";

import { useEffect } from "react";
import { Explore } from "@/components/Explore";
import { GuidePlayer } from "@/components/GuidePlayer";
import { Settings } from "@/components/Settings";
import { Setup } from "@/components/Setup";
import { Today, Yesterday } from "@/components/Today";
import { Timer } from "@/components/Timer";
import { GUIDES } from "@/lib/guides";
import { useScreen } from "@/lib/navigation";
import { useKadam, useToday } from "@/lib/store";

export default function Page() {
  const state = useKadam();
  const today = useToday();
  const screen = useScreen();
  const lang = state?.lang;

  useEffect(() => {
    if (lang) document.documentElement.lang = lang;
  }, [lang]);

  if (state === undefined || !today) return <main />;
  if (state === null) return <Setup />;
  if (state.timer) return <Timer state={state} timer={state.timer} />;
  if (screen === "settings") return <Settings state={state} />;
  if (screen === "yesterday") return <Yesterday state={state} today={today} />;
  if (screen === "explore") return <Explore state={state} />;
  const guide = GUIDES.find((g) => g.id === screen);
  if (guide) return <GuidePlayer guide={guide} state={state} today={today} />;
  return <Today state={state} today={today} />;
}
