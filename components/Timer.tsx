"use client";

import { useEffect, useRef, useState } from "react";
import { speakAloud, stopSpeaking } from "@/lib/sound";
import { update } from "@/lib/store";
import { clock, elapsed, minutesOn, pauseOrResume, timerLog } from "@/lib/streak";
import { useSteps } from "@/lib/useSteps";
import type { Log, State, Timer as RunningTimer } from "@/lib/types";
import { messages } from "@/messages";
import { estimated } from "@/messages/progress";
import { Heading } from "./Heading";
import { Icon } from "./Icon";
import { MoveRing } from "./MoveRing";
import { DOUBLE_TAP_MS } from "./Today";

export function Timer({ state, timer }: { state: State; timer: RunningTimer }) {
  const [now, setNow] = useState(Date.now);
  const t = messages[state.lang];
  const changedAt = useRef(0);
  const paused = timer.pausedAt !== undefined;
  const spent = elapsed(timer, now);
  const count = Math.ceil(-spent / 1000) - 1; // 3, 2, 1, then 0 for "Go!"
  const starting = spent < 0;
  const left = timer.minutes === undefined ? undefined : timer.minutes * 60_000 - spent;
  const over = left !== undefined && left <= 0;
  const steps = useSteps(timer.activity === "walk" && !starting && !paused);
  const awake = !paused && (left !== undefined || timer.walk !== undefined);
  const { date, steps: counted, pace } = timerLog(timer, now);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const interval = setInterval(tick, starting ? 100 : 1000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [starting]);

  // The buttons change under the finger when the screen opens and when the countdown ends.
  useEffect(() => {
    changedAt.current = Date.now();
  }, [starting]);

  // Keeps the screen on, because a locked phone couldn't count steps or say that the time is over.
  useEffect(() => {
    if (!awake) return;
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
  }, [awake]);

  useEffect(() => {
    if (!over) return;
    const added = finish();
    if (!added) return; // already finished in another tab
    const { activity, minutes } = added;
    const total = minutesOn(state.logs, added.date) + minutes;
    void speakAloud(state.lang, { key: "timeUp", activity, minutes, left: Math.max(0, state.goal - total) });
  }, [over]);

  function finish(): Log | undefined {
    steps.flush.current();
    let added: Log | undefined;
    update((s) => {
      if (!s.timer) return {};
      added = timerLog(s.timer, Date.now());
      return { timer: undefined, logs: [...s.logs, added], result: added.steps ? added.at : undefined };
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

  function cancel() {
    stopSpeaking(); // Kadam may still be saying that it started
    update(() => ({ timer: undefined }));
  }

  if (starting) {
    return (
      <main className="screen">
        <Heading>{t.activity[timer.activity]}</Heading>
        <div className="timer">
          <Icon name={timer.activity} size={96} />
          <p className="count" role="timer" aria-live="assertive">
            <span key={count}>{count || t.go}</span>
          </p>
        </div>
        <button className="quiet pause" onClick={() => once(cancel)}>
          <Icon name="back" size={32} />
          {t.back}
        </button>
      </main>
    );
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
        {timer.walk && <p className="live-steps">{t.steps(timer.walk.steps)}</p>}
        {counted && pace !== undefined && <p>{estimated(state.lang, counted)}</p>}
        <MoveRing minutes={minutesOn(state.logs, date) + Math.max(0, Math.floor(spent / 60_000))} goal={state.goal} t={t} />
        {timer.walk && !paused && <p className="hint">{t.keepOpen}</p>}
        {steps.ask && (
          <button className="quiet" onClick={steps.ask}>
            {t.countSteps}
          </button>
        )}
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
