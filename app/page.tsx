"use client";

import { useEffect } from "react";
import { Community } from "@/components/Community";
import { Explore } from "@/components/Explore";
import { Group } from "@/components/Group";
import { GuidePlayer } from "@/components/GuidePlayer";
import { NewGroup } from "@/components/NewGroup";
import { Settings } from "@/components/Settings";
import { Setup } from "@/components/Setup";
import { Today, Yesterday } from "@/components/Today";
import { Timer } from "@/components/Timer";
import { WalkResult } from "@/components/WalkResult";
import { useGroupSync } from "@/lib/communityClient";
import { GUIDES } from "@/lib/guides";
import { followInvite, useScreen } from "@/lib/navigation";
import { useKadam, useToday } from "@/lib/store";

export default function Page() {
  const state = useKadam();
  const today = useToday();
  const screen = useScreen();
  const lang = state?.lang;

  useEffect(() => {
    if (lang) document.documentElement.lang = lang;
  }, [lang]);

  const ready = Boolean(state); // a link waits until setup is done
  useEffect(() => {
    if (ready) followInvite();
  }, [ready, screen]);

  useGroupSync(state, today);

  if (state === undefined || !today) return <main />;
  if (state === null) return <Setup />;
  if (state.timer) return <Timer state={state} timer={state.timer} />;
  const walk = state.result && state.logs.find((l) => l.at === state.result && l.date === today);
  if (walk) return <WalkResult state={state} log={walk} />;
  if (screen === "settings") return <Settings state={state} />;
  if (screen === "yesterday") return <Yesterday state={state} today={today} />;
  if (screen === "explore") return <Explore state={state} />;
  if (screen === "community" || screen === "leaderboard") return <Community part={screen} state={state} today={today} />;
  if (screen === "new-group") return <NewGroup state={state} today={today} />;
  if (screen.startsWith("group=")) return <Group key={screen} id={screen.slice(6)} state={state} today={today} />;
  const guide = GUIDES.find((g) => g.id === screen);
  if (guide) return <GuidePlayer guide={guide} state={state} today={today} />;
  return <Today state={state} today={today} />;
}
