"use client";

import { useRef } from "react";
import { closeScreen, openScreen } from "@/lib/navigation";
import { update } from "@/lib/store";
import {
  activeDays, addDays, addLog, COUNTDOWN_MS, latestLog, minutesOn, recentLogs, removeLatest, streakStatus, weekDates, weekStart,
} from "@/lib/streak";
import { ACTIVITIES, type Activity, type State } from "@/lib/types";
import { allowSteps } from "@/lib/useSteps";
import { messages, type Messages } from "@/messages";
import { Heading } from "./Heading";
import { Icon } from "./Icon";
import { MoveRing } from "./MoveRing";
import { Tabs } from "./Tabs";
import { Voice } from "./Voice";
import { Plant } from "./Plant";
import { estimated } from "@/messages/progress";

/** A double tap must not start, add or undo something by accident. */
export const DOUBLE_TAP_MS = 800;

type Props = { state: State; today: string };

export function Today({ state, today }: Props) {
  const t = messages[state.lang];

  async function start(activity: Activity) {
    if (activity === "walk") await allowSteps().catch(() => {}); // the 3, 2, 1 waits for the answer
    update(() => ({ timer: { activity, startedAt: Date.now() + COUNTDOWN_MS, note: "" } }));
  }

  return (
    <main className="screen">
      <header className="top">
        <h1>{t.greeting(state.name)}</h1>
        <button className="quiet" onClick={() => openScreen("settings")}>
          <Icon name="settings" size={28} />
          {t.settings}
        </button>
      </header>
      <Progress state={state} today={today} t={t} />
      <h2>{t.todayTitle}</h2>
      <Voice state={state} today={today} t={t} />
      <ActivityGrid
        state={state}
        date={today}
        t={t}
        playable
        onPick={start}
      />
      <Recent state={state} today={today} t={t} />
      <Plant state={state} />
      <button className="link" onClick={() => openScreen("yesterday")}>
        {t.forgot}
      </button>
      <Tabs current="today" t={t} />
    </main>
  );
}

export function Yesterday({ state, today }: Props) {
  const t = messages[state.lang];
  const date = addDays(today, -1);
  const inLastWeek = weekStart(date) !== weekStart(today);
  const added = state.logs.some((l) => l.date === date);

  /** Marks it as done. Nobody timed it, so it counts for the streak but adds no minutes. */
  function add(activity: Activity) {
    if (latestLog(state.logs, activity, date)) return;
    update((s) => ({ logs: addLog(s.logs, { at: Date.now(), activity, date, minutes: 0 }, today) }));
  }

  return (
    <main className="screen">
      <Heading>{t.yesterdayTitle}</Heading>
      <ActivityGrid state={state} date={date} t={t} onPick={add} />
      <p role="status">{inLastWeek && added ? t.lastWeek : ""}</p>
      <button className="primary bottom" onClick={closeScreen}>
        {t.save}
      </button>
    </main>
  );
}

/** The last three entries of any kind, with the steps and pace of a walk. */
function Recent({ state, today, t }: Props & { t: Messages }) {
  const logs = recentLogs(state.logs, 3);
  if (!logs.length) return null;
  return (
    <section>
      <h2>{t.recent}</h2>
      <ul className="recent">
        {logs.map((l) => (
          <li key={l.at}>
            <Icon name={l.activity} size={36} />
            <p>
              <b>{l.note || t.activity[l.activity]}</b>
              <small>
                {t.day(l.date, today)} · {l.minutes ? t.minutes(l.minutes) : t.done}
              </small>
            </p>
            {l.steps && (
              <p className="recent-steps">
                <b>{t.steps(l.steps)}</b>
                {l.pace !== undefined && <small>{estimated(state.lang, l.steps)}</small>}
                {l.pace !== undefined && <small>{t.pace(l.pace)}</small>}
              </p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The streak and today's ring side by side, then the week. */
function Progress({ state, today, t }: Props & { t: Messages }) {
  const start = weekStart(today);
  const { streak, best, needed } = streakStatus(state.logs, today);

  return (
    <section className="week">
      <div className="summary">
        <h2 className="stat" role="status">
          <span className="stat-top">{streak || <Icon name="footprint" size={56} />}</span>{" "}
          {streak ? t.streak : t.noStreak}
        </h2>
        <MoveRing minutes={minutesOn(state.logs, today)} goal={state.goal} t={t} />
      </div>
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
      <p>{needed ? t.streakNeeds(needed) : t.streakRule(activeDays(state.logs, start))}</p>
      {best > streak && <p>{t.best(best)}</p>}
    </section>
  );
}

type GridProps = {
  state: State;
  date: string;
  t: Messages;
  /** Shows a play sign, because tapping starts the activity. */
  playable?: boolean;
  onPick: (activity: Activity) => void;
};

/** One day's activity buttons, each with its total and Undo. */
function ActivityGrid({ state, date, t, playable, onPick }: GridProps) {
  // Also set on opening, because Finish may have been double-tapped on the screen before.
  const changedAt = useRef(Date.now());

  // Keeps an activity that was logged and then removed in Settings, so it can still be undone.
  const shown = ACTIVITIES.filter((a) => state.activities.includes(a) || latestLog(state.logs, a, date));

  /** Runs one change and ignores the second half of a double tap. */
  function once(change: () => void) {
    if (Date.now() - changedAt.current < DOUBLE_TAP_MS) return;
    changedAt.current = Date.now();
    change();
  }

  function undo(activity: Activity, button: HTMLElement) {
    button.parentElement?.querySelector("button")?.focus(); // this button may be about to disappear
    update((s) => ({ logs: removeLatest(s.logs, activity, date) }));
  }

  return (
    <div className="grid">
      {shown.map((a) => {
        const latest = latestLog(state.logs, a, date);
        const name = latest?.note || t.activity[a];
        const minutes = minutesOn(state.logs, date, a);
        return (
          <div key={a} className={latest ? "activity done" : "activity"}>
            <button onClick={() => once(() => onPick(a))}>
              {playable && (
                <span className="play">
                  <Icon name="play" size={26} />
                </span>
              )}
              <Icon name={a} size={latest ? 36 : 64} />
              <span>{name}</span>
              {latest && (
                <span className="done-mark">
                  <Icon name="check" size={28} />
                  {minutes ? t.minutes(minutes) : t.done}
                </span>
              )}
            </button>
            {latest && (
              <button
                className="undo"
                aria-label={`${t.undo}, ${name}`}
                onClick={(e) => {
                  const button = e.currentTarget;
                  once(() => undo(a, button));
                }}
              >
                {t.undo}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
