"use client";

import { useEffect, useRef, useState } from "react";
import { speakAloud } from "@/lib/sound";
import { update } from "@/lib/store";
import { clock, elapsed, minutesOn, pauseOrResume, timerLog } from "@/lib/streak";
import type { Log, State, Timer as RunningTimer } from "@/lib/types";
import { messages } from "@/messages";
import { Heading } from "./Heading";
import { Icon } from "./Icon";
import { MoveRing } from "./MoveRing";
import { DOUBLE_TAP_MS } from "./Today";

export function Timer({ state, timer }: { state: State; timer: RunningTimer }) {
  const [now, setNow] = useState(Date.now);
  const t = messages[state.lang];
  const changedAt = useRef(timer.startedAt); // the tap that started it
  const paused = timer.pausedAt !== undefined;
  const spent = elapsed(timer, now);
  const left = timer.minutes === undefined ? undefined : timer.minutes * 60_000 - spent;
  const over = left !== undefined && left <= 0;
  const countingDown = left !== undefined && !paused;
  const { date } = timerLog(timer, now);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const interval = setInterval(tick, 1000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);

  // Keeps the screen on, because a locked phone couldn't say that the time is over.
  useEffect(() => {
    if (!countingDown) return;
    let lock: WakeLockSentinel | undefined;
    let ended = false;
    const hold = async () => {
      if (document.visibilityState !== "visible") return;
      lock = await navigator.wakeLock?.request("screen").catch(() => undefined);
      if (ended) void lock?.release();
    };
    void hold();
    document.addEventListener("visibilitychange", hold); // phones let go when the app is hidden
    return () => {
      ended = true;
      document.removeEventListener("visibilitychange", hold);
      void lock?.release();
    };
  }, [countingDown]);

  useEffect(() => {
    if (!over) return;
    const added = finish();
    if (!added) return; // already finished in another tab
    const { activity, minutes } = added;
    const total = minutesOn(state.logs, added.date) + minutes;
    void speakAloud(state.lang, { key: "timeUp", activity, minutes, left: Math.max(0, state.goal - total) });
  }, [over]);

  function finish(): Log | undefined {
    let added: Log | undefined;
    update((s) => {
      if (!s.timer) return {};
      added = timerLog(s.timer, Date.now());
      return { timer: undefined, logs: [...s.logs, added] };
    });
    return added;
  }

  /** Runs one change and ignores the second half of a double tap. */
  function once(change: () => void) {
    if (Date.now() - changedAt.current < DOUBLE_TAP_MS) return;
    changedAt.current = Date.now();
    change();
  }

  function togglePause() {
    setNow(Date.now());
    update((s) => ({ timer: s.timer && pauseOrResume(s.timer, Date.now()) }));
  }

  return (
    <main className="screen">
      <Heading>{t.activity[timer.activity]}</Heading>
      {timer.activity === "other" && (
        <>
          <label htmlFor="note">{t.otherNote}</label>
          <input
            id="note"
            maxLength={40}
            value={timer.note}
            onChange={(e) => {
              const note = e.target.value;
              update((s) => ({ timer: s.timer && { ...s.timer, note } }));
            }}
          />
        </>
      )}
      <div className="timer">
        <Icon name={timer.activity} size={96} />
        <p className={paused ? "clock paused" : "clock"} role="timer">
          {clock(left === undefined ? spent : Math.ceil(left / 1000) * 1000)}
        </p>
        <MoveRing minutes={minutesOn(state.logs, date) + Math.max(0, Math.floor(spent / 60_000))} goal={state.goal} t={t} />
      </div>
      <button className="quiet pause" onClick={() => once(togglePause)}>
        <Icon name={paused ? "play" : "pause"} size={32} />
        {paused ? t.resume : t.pause}
      </button>
      <button className="primary" onClick={() => once(finish)}>
        {t.finish}
      </button>
    </main>
  );
}
