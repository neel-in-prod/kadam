"use client";

import { useEffect, useState } from "react";
import { update } from "@/lib/store";
import { clock, minutesOn, timerLog } from "@/lib/streak";
import type { State, Timer as RunningTimer } from "@/lib/types";
import { messages } from "@/messages";
import { Heading } from "./Heading";
import { Icon } from "./Icon";
import { MoveRing } from "./MoveRing";
import { DOUBLE_TAP_MS } from "./Today";

export function Timer({ state, timer }: { state: State; timer: RunningTimer }) {
  const [now, setNow] = useState(Date.now);
  const t = messages[state.lang];
  const elapsed = now - timer.startedAt;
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

  function finish() {
    if (Date.now() - timer.startedAt < DOUBLE_TAP_MS) return; // the tap that started it
    update((s) => (s.timer ? { timer: undefined, logs: [...s.logs, timerLog(s.timer, Date.now())] } : {}));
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
        <p className="clock" role="timer">
          {clock(elapsed)}
        </p>
        <MoveRing minutes={minutesOn(state.logs, date) + Math.max(0, Math.floor(elapsed / 60_000))} t={t} />
      </div>
      {/* Only at first, for a wrong tap. Later it could throw away a long walk. */}
      {elapsed < 60_000 && (
        <button className="quiet" onClick={() => update(() => ({ timer: undefined }))}>
          {t.cancel}
        </button>
      )}
      <button className="primary" onClick={finish}>
        {t.finish}
      </button>
    </main>
  );
}
