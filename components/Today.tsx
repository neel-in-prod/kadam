"use client";

import { useRef, useState } from "react";
import { update } from "@/lib/store";
import { activeDays, addDays, addLog, goalFor, removeLog, weekDates, weekStart, weekStreak } from "@/lib/streak";
import type { Activity, State } from "@/lib/types";
import { messages, type Messages } from "@/messages";
import { Heading } from "./Heading";
import { Icon } from "./Icon";

/** Undo appears under the finger that just tapped, so a double tap must not trigger it. */
const DOUBLE_TAP_MS = 800;

type Props = { state: State; today: string; onSettings: () => void };

export function Today({ state, today, onSettings }: Props) {
  const [showYesterday, setShowYesterday] = useState(false);
  const t = messages[state.lang];

  if (showYesterday) {
    return (
      <main className="screen">
        <button className="quiet" onClick={() => setShowYesterday(false)}>
          {t.back}
        </button>
        <Heading>{t.yesterdayTitle}</Heading>
        <ActivityButtons state={state} date={addDays(today, -1)} today={today} t={t} />
        <button className="primary bottom" onClick={() => setShowYesterday(false)}>
          {t.save}
        </button>
      </main>
    );
  }

  return (
    <main className="screen">
      <header className="top">
        <h1>{t.greeting(state.name)}</h1>
        <button className="quiet" onClick={onSettings}>
          <Icon name="settings" size={28} />
          {t.settings}
        </button>
      </header>
      <Week state={state} today={today} t={t} />
      <h2>{t.todayTitle}</h2>
      <ActivityButtons state={state} date={today} today={today} t={t} />
      <button className="link" onClick={() => setShowYesterday(true)}>
        {t.forgot}
      </button>
    </main>
  );
}

function Week({ state, today, t }: { state: State; today: string; t: Messages }) {
  const start = weekStart(today);
  const days = activeDays(state.logs, start);
  const goal = goalFor(state.goals, start);
  const streak = weekStreak(state.logs, state.goals, today);

  return (
    <section className="week" aria-labelledby="week">
      <h2 id="week">{t.thisWeek}</h2>
      <p className="progress" role="status">
        {days >= goal ? t.goalMet(days) : t.progress(days, goal)}
      </p>
      <ol className="path" aria-hidden="true">
        {weekDates(start).map((date, i) => (
          <li key={date} className={date === today ? "is-today" : undefined}>
            <span className="step">
              {state.logs.some((l) => l.date === date) && <Icon name="footprint" size={34} />}
            </span>
            {t.weekdays[i]}
          </li>
        ))}
      </ol>
      <p>{streak ? t.streak(streak) : t.noStreak}</p>
    </section>
  );
}

type ButtonsProps = { state: State; date: string; today: string; t: Messages };

function ActivityButtons({ state, date, today, t }: ButtonsProps) {
  const loggedAt = useRef<Partial<Record<Activity, number>>>({});

  function log(activity: Activity) {
    loggedAt.current[activity] = Date.now();
    update((s) => ({ logs: addLog(s.logs, activity, date, today) }));
  }

  function undo(activity: Activity) {
    if (Date.now() - (loggedAt.current[activity] ?? 0) < DOUBLE_TAP_MS) return;
    update((s) => ({ logs: removeLog(s.logs, activity, date) }));
  }

  return (
    <div className="grid">
      {state.activities.map((a) => {
        const done = state.logs.some((l) => l.activity === a && l.date === date);
        const name = t.activity[a];
        // One button in both states, so keyboard focus stays put.
        return (
          <button
            key={a}
            className={done ? "activity done" : "activity"}
            aria-label={done ? `${name}, ${t.done}. ${t.undo}` : name}
            onClick={() => (done ? undo(a) : log(a))}
          >
            <Icon name={a} size={done ? 36 : 64} />
            <span>{name}</span>
            {done && (
              <>
                <span className="done-mark">
                  <Icon name="check" size={28} />
                  {t.done}
                </span>
                <span className="undo">{t.undo}</span>
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}
