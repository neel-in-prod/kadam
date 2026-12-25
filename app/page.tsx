"use client";

import { useEffect, useState } from "react";
import { Settings } from "@/components/Settings";
import { Setup } from "@/components/Setup";
import { Today } from "@/components/Today";
import { useKadam, useToday } from "@/lib/store";

export default function Page() {
  const state = useKadam();
  const today = useToday();
  const [inSettings, setInSettings] = useState(false);
  const lang = state?.lang;

  useEffect(() => {
    if (lang) document.documentElement.lang = lang;
  }, [lang]);

  if (state === undefined || !today) return <main />;
  if (state === null) return <Setup today={today} />;
  if (inSettings) return <Settings state={state} today={today} onClose={() => setInSettings(false)} />;
  return <Today state={state} today={today} onSettings={() => setInSettings(true)} />;
}
