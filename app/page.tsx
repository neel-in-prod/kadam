"use client";

import { useEffect } from "react";
import { Settings } from "@/components/Settings";
import { Setup } from "@/components/Setup";
import { Today, Yesterday } from "@/components/Today";
import { Timer } from "@/components/Timer";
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
  return <Today state={state} today={today} />;
}
