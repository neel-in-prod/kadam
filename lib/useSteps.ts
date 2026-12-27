"use client";

import { useEffect, useRef, useState } from "react";
import { addSteps, stepCounter } from "./steps";
import { update } from "./store";

type AsksFirst = { requestPermission?: () => Promise<"granted" | "denied"> };

/** iPhones ask before sharing movement, and only right after a tap. Other phones don't ask. */
export async function allowSteps(): Promise<void> {
  const motion = globalThis.DeviceMotionEvent as unknown as AsksFirst | undefined;
  if (motion?.requestPermission) await motion.requestPermission();
}

/**
 * Counts steps into the running timer while `on`. Phones share movement only while Kadam is on the screen.
 * `flush` saves the steps of the last second. `ask` is there when the phone wants a tap before it allows this.
 */
export function useSteps(on: boolean) {
  const flush = useRef(() => {});
  const [mustAsk, setMustAsk] = useState(false);

  useEffect(() => {
    if (!on) return;
    allowSteps().catch(() => setMustAsk(true));
    const count = stepCounter();
    let steps = 0;
    let heard = false;
    const onMotion = ({ accelerationIncludingGravity: a }: DeviceMotionEvent) => {
      if (a?.x == null || a.y == null || a.z == null) return; // computers send one empty event
      heard = true;
      steps += count(Math.hypot(a.x, a.y, a.z), Date.now());
    };
    const save = () => {
      if (!heard) return;
      const more = steps;
      steps = 0;
      heard = false;
      update((s) => (s.timer ? { timer: addSteps(s.timer, more, Date.now()) } : {}));
    };
    flush.current = save;
    window.addEventListener("devicemotion", onMotion);
    document.addEventListener("visibilitychange", save);
    const every = setInterval(save, 1000);
    return () => {
      save();
      flush.current = () => {};
      window.removeEventListener("devicemotion", onMotion);
      document.removeEventListener("visibilitychange", save);
      clearInterval(every);
    };
  }, [on]);

  const ask = () => void allowSteps().catch(() => {}).finally(() => setMustAsk(false));
  return { flush, ask: mustAsk ? ask : undefined };
}
