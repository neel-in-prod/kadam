"use client";

import { useRef, useState } from "react";
import { closeScreen, openScreen } from "@/lib/navigation";
import { update } from "@/lib/store";
import {
  activeDays, addDays, addLog, dayStreak, latestLog, minutesOn, removeLatest, RING_MINUTES, weekDates, weekStart,
} from "@/lib/streak";
import { ACTIVITIES, type Activity, type State } from "@/lib/types";
import { messages, type Messages } from "@/messages";
import { Heading } from "./Heading";
import { Icon } from "./Icon";

const MINUTE_CHOICES = [5, 10, 20, 30];

/** A double tap must not undo what was just added, or undo twice. */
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
      <Streak state={state} today={today} t={t} />
      <h2>{t.todayTitle}</h2>
      <Day state={state} date={today} today={today} t={t} />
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
      <Day state={state} date={date} today={today} t={t} />
      <p role="status">{inLastWeek && added ? t.lastWeek : ""}</p>
      <button className="primary bottom" onClick={closeScreen}>
        {t.save}
      </button>
    </main>
  );
}

function Streak({ state, today, t }: Props & { t: Messages }) {
  const start = weekStart(today);
  const streak = dayStreak(state.logs, today);

  return (
    <section className="week">
      <h2 className="progress" role="status">
        {streak ? t.streak(streak) : t.noStreak}
      </h2>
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
      <p>{t.streakRule(activeDays(state.logs, start))}</p>
    </section>
  );
}

function MoveRing({ minutes, t }: { minutes: number; t: Messages }) {
  return (
    <div className="ring">
      <svg viewBox="0 0 100 100" width="88" height="88" aria-hidden="true">
        <circle cx="50" cy="50" r="42" />
        {minutes > 0 && (
          <circle
            className="ring-fill"
            cx="50"
            cy="50"
            r="42"
            pathLength="100"
            strokeDasharray="100 100"
            strokeDashoffset={100 - Math.min(100, (minutes / RING_MINUTES) * 100)}
          />
        )}
      </svg>
      <p role="status">{minutes >= RING_MINUTES ? t.ringDone(minutes) : t.ring(minutes)}</p>
    </div>
  );
}

/** One day's ring and activity buttons. */
function Day({ state, date, today, t }: Props & { date: string; t: Messages }) {
  const changedAt = useRef(0);
  const sheet = useRef<HTMLDialogElement>(null);
  const [choosing, setChoosing] = useState<Activity>("walk");
  const [note, setNote] = useState("");

  // Keeps an activity that was logged and then removed in Settings, so it can still be undone.
  const shown = ACTIVITIES.filter((a) => state.activities.includes(a) || latestLog(state.logs, a, date));

  function choose(activity: Activity) {
    setChoosing(activity);
    setNote("");
    sheet.current?.showModal();
  }

  function add(minutes: number) {
    if (!sheet.current?.open) return; // second half of a double tap
    sheet.current.close();
    changedAt.current = Date.now();
    const log = { at: Date.now(), activity: choosing, date, minutes, ...(note.trim() && { note: note.trim() }) };
    update((s) => ({ logs: addLog(s.logs, log, today) }));
  }

  function undo(activity: Activity, button: HTMLElement) {
    if (Date.now() - changedAt.current < DOUBLE_TAP_MS) return;
    changedAt.current = Date.now();
    button.parentElement?.querySelector("button")?.focus(); // this button may be about to disappear
    update((s) => ({ logs: removeLatest(s.logs, activity, date) }));
  }

  return (
    <>
      <MoveRing minutes={minutesOn(state.logs, date)} t={t} />
      <div className="grid">
        {shown.map((a) => {
          const latest = latestLog(state.logs, a, date);
          const name = latest?.note || t.activity[a];
          return (
            <div key={a} className={latest ? "activity done" : "activity"}>
              <button aria-haspopup="dialog" onClick={() => choose(a)}>
                <Icon name={a} size={latest ? 36 : 64} />
                <span>{name}</span>
                {latest && (
                  <span className="done-mark">
                    <Icon name="check" size={28} />
                    {t.minutes(minutesOn(state.logs, date, a))}
                  </span>
                )}
              </button>
              {latest && (
                <button className="undo" aria-label={`${t.undo}, ${name}`} onClick={(e) => undo(a, e.currentTarget)}>
                  {t.undo}
                </button>
              )}
            </div>
          );
        })}
      </div>

      <dialog ref={sheet} className="sheet" aria-labelledby="sheet-title">
        <div className="sheet-body">
          <h2 id="sheet-title">
            {t.activity[choosing]}: {t.howLong}
          </h2>
          {choosing === "other" && (
            <>
              <label htmlFor="note">{t.otherNote}</label>
              <input id="note" maxLength={40} value={note} onChange={(e) => setNote(e.target.value)} />
            </>
          )}
          <div className="grid">
            {MINUTE_CHOICES.map((m) => (
              <button key={m} className="primary" onClick={() => add(m)}>
                {t.minutes(m)}
              </button>
            ))}
          </div>
          <button className="quiet" onClick={() => sheet.current?.close()}>
            {t.cancel}
          </button>
        </div>
      </dialog>
    </>
  );
}
