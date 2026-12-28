import { walked } from "./steps";
import type { Activity, Log, State, Timer } from "./types";

/** Days with a complete ring that keep a streak going, which leaves 3 rest days a week. */
export const DAYS_PER_WEEK = 4;
/** Most a single timer can add, in case someone forgets to finish it. */
export const MAX_TIMER_MINUTES = 180;

/** 3, 2, 1, Go: a second each before every timer starts. */
export const COUNTDOWN_MS = 4000;

const indianDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function todayInIndia(now = new Date()): string {
  return indianDate.format(now);
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Weeks run Monday to Sunday. */
export function weekStart(date: string): string {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay();
  return addDays(date, -((day + 6) % 7));
}

export function weekDates(start: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

type Entries = Pick<State, "logs" | "goal" | "oldGoals">;

/** The days whose Move Ring was completed, each measured against the goal of that day. */
export function ringDays({ logs, goal, oldGoals = [] }: Entries): Set<string> {
  const dates = [...new Set(logs.map((l) => l.date))];
  return new Set(dates.filter((d) => minutesOn(logs, d) >= (oldGoals.find((old) => d <= old.until)?.goal ?? goal)));
}

/** Changes the goal from today on. Days already done keep the goal they had, so the streak behind them stays. */
export function changeGoal({ goal: before, oldGoals = [] }: Entries, goal: number, today: string): Pick<State, "goal" | "oldGoals"> {
  const until = addDays(today, -1);
  return { goal, oldGoals: oldGoals.at(-1)?.until === until ? oldGoals : [...oldGoals, { until, goal: before }] };
}

export function ringsInWeek(rings: Set<string>, start: string): number {
  return weekDates(start).filter((d) => rings.has(d)).length;
}

/**
 * Counts days with a complete ring. A finished week with too few of them ends the streak.
 * The current week never ends it, and a week in which the streak began only counts from its first complete ring.
 *
 * `best` is the longest streak so far. `needed` is how many more rings this week the streak depends on,
 * given only when at most one more rest day is left and the streak can still be kept. Otherwise it is 0.
 */
export function streakStatus(rings: Set<string>, today: string): { streak: number; best: number; needed: number } {
  const first = [...rings].reduce((min, d) => (d < min ? d : min), today);
  const current = weekStart(today);
  let streak = 0;
  let best = 0;
  let missing = 0;
  for (let week = weekStart(first); week <= current; week = addDays(week, 7)) {
    const days = weekDates(week).map((d) => rings.has(d));
    const count = days.filter(Boolean).length;
    const missedBeforeStart = streak ? 0 : Math.max(0, days.indexOf(true));
    missing = DAYS_PER_WEEK - missedBeforeStart - count;
    streak += count;
    best = Math.max(best, streak);
    if (week < current && (count === 0 || missing > 0)) streak = 0;
  }
  const daysLeft = weekDates(current).filter((d) => d >= today && !rings.has(d)).length;
  const atRisk = streak > 0 && missing > 0 && missing <= daysLeft && daysLeft - missing <= 1;
  return { streak, best, needed: atRisk ? missing : 0 };
}

/** The last day the streak lasts without another complete ring. */
export function streakEnds(rings: Set<string>, today: string): string {
  const start = weekStart(today);
  return addDays(start, streakStatus(rings, addDays(start, 7)).streak ? 13 : 6);
}

export function minutesOn(logs: Log[], date: string, activity?: Activity): number {
  return logs
    .filter((l) => l.date === date && (!activity || l.activity === activity))
    .reduce((sum, l) => sum + l.minutes, 0);
}

/** Only today and yesterday can be logged. */
export function addLog(logs: Log[], log: Log, today: string): Log[] {
  return log.date === today || log.date === addDays(today, -1) ? [...logs, log] : logs;
}

export function latestLog(logs: Log[], activity: Activity, date: string): Log | undefined {
  return logs.findLast((l) => l.activity === activity && l.date === date);
}

export function removeLatest(logs: Log[], activity: Activity, date: string): Log[] {
  const latest = latestLog(logs, activity, date);
  return logs.filter((l) => l !== latest);
}

/** Milliseconds of activity so far, without pauses. */
export function elapsed({ startedAt, pausedAt, paused = 0 }: Timer, now: number): number {
  return (pausedAt ?? now) - startedAt - paused;
}

export function pauseOrResume(timer: Timer, now: number): Timer {
  const { pausedAt, paused = 0, ...rest } = timer;
  return pausedAt === undefined ? { ...timer, pausedAt: now } : { ...rest, paused: paused + now - pausedAt };
}

/** The entry a finished timer adds, on the day it was started. Any activity earns at least a minute. */
export function timerLog(timer: Timer, now: number): Log {
  const { activity, startedAt, note } = timer;
  const most = timer.minutes ?? MAX_TIMER_MINUTES;
  const spent = elapsed(timer, now);
  const minutes = Math.min(most, Math.max(1, Math.round(spent / 60_000)));
  const date = todayInIndia(new Date(startedAt));
  return { at: now, activity, date, minutes, ...(note.trim() && { note: note.trim() }), ...walked(timer, Math.min(spent, most * 60_000)) };
}

/** The latest entries, newest day first. */
export function recentLogs(logs: Log[], count: number): Log[] {
  return logs.toSorted((a, b) => b.date.localeCompare(a.date) || b.at - a.at).slice(0, count);
}

/** 65 seconds is "1:05", an hour is "1:00:00". */
export function clock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const [h, m, s] = [Math.floor(total / 3600), Math.floor(total / 60) % 60, total % 60];
  const pad = (n: number) => String(n).padStart(2, "0");
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}
