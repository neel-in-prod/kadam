"use client";

import { useRef } from "react";
import { closeScreen, openScreen } from "@/lib/navigation";
import { update } from "@/lib/store";
import { activeDays, addDays, addLog, goalFor, removeLog, setNote, weekDates, weekStart, weekStreak } from "@/lib/streak";
import { ACTIVITIES, type Activity, type State } from "@/lib/types";
import { messages, type Messages } from "@/messages";
import { Heading } from "./Heading";
import { Icon } from "./Icon";

/** Undo appears under the finger that just tapped, so a double tap must not trigger it. */
const DOUBLE_TAP_MS = 800;

type Props = { state: State; today: string };

export function Today({ state, today }: Props) {
  const t = messages[state.lang];

  return (
    <main className="screen">
      <header className="top">
        <h1>{t.greeting(state.name)}</h1>
        <button className="quiet" onClick={() => openScreen("settings")}>
          <Icon name="settings" size={28} />
          {t.settings}
        </button>
      </header>
      <Week state={state} today={today} t={t} />
      <h2>{t.todayTitle}</h2>
      <ActivityButtons state={state} date={today} today={today} t={t} />
      <button className="link" onClick={() => openScreen("yesterday")}>
        {t.forgot}
      </button>
    </main>
  );
}

export function Yesterday({ state, today }: Props) {
  const t = messages[state.lang];
  const date = addDays(today, -1);
  const inLastWeek = weekStart(date) !== weekStart(today);
  const added = state.logs.some((l) => l.date === date);

  return (
    <main className="screen">
      <Heading>{t.yesterdayTitle}</Heading>
      <ActivityButtons state={state} date={date} today={today} t={t} />
      <p role="status">{inLastWeek && added ? t.lastWeek : ""}</p>
      <button className="primary bottom" onClick={closeScreen}>
        {t.save}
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
    if (logged(activity)) return;
    loggedAt.current[activity] = Date.now();
    update((s) => ({ logs: addLog(s.logs, activity, date, today) }));
  }

  function undo(activity: Activity, button: HTMLElement) {
    if (Date.now() - (loggedAt.current[activity] ?? 0) < DOUBLE_TAP_MS) return;
    button.parentElement?.querySelector("button")?.focus(); // this button is about to disappear
    update((s) => ({ logs: removeLog(s.logs, activity, date) }));
  }

  const logged = (a: Activity) => state.logs.find((l) => l.activity === a && l.date === date);
  // Keeps an activity that was logged and then removed in Settings, so it can still be undone.
  const shown = ACTIVITIES.filter((a) => state.activities.includes(a) || logged(a));
  const other = logged("other");

  return (
    <>
      <div className="grid">
        {shown.map((a) => {
          const entry = logged(a);
          const name = entry?.note || t.activity[a];
          return (
            <div key={a} className={entry ? "activity done" : "activity"}>
              <button aria-disabled={!!entry} onClick={() => log(a)}>
                <Icon name={a} size={entry ? 36 : 64} />
                <span>{name}</span>
                {entry && (
                  <span className="done-mark">
                    <Icon name="check" size={28} />
                    {t.done}
                  </span>
                )}
              </button>
              {entry && (
                <button className="undo" aria-label={`${t.undo}, ${name}`} onClick={(e) => undo(a, e.currentTarget)}>
                  {t.undo}
                </button>
              )}
            </div>
          );
        })}
      </div>
      {other && (
        <>
          <label htmlFor="note">{t.otherNote}</label>
          <input
            id="note"
            maxLength={40}
            value={other.note ?? ""}
            onChange={(e) => {
              const note = e.target.value;
              update((s) => ({ logs: setNote(s.logs, "other", date, note) }));
            }}
          />
        </>
      )}
    </>
  );
}
