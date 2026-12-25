import type { Activity, Goal, Log } from "./types";

export const DEFAULT_GOAL = 4;
export const MIN_GOAL = 2;
export const MAX_GOAL = 7;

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

export function activeDays(logs: Log[], start: string): number {
  const active = new Set(logs.map((l) => l.date));
  return weekDates(start).filter((d) => active.has(d)).length;
}

export function goalFor(goals: Goal[], start: string): number {
  const past = goals.filter((g) => g.weekStart <= start);
  if (!past.length) return DEFAULT_GOAL;
  return past.reduce((a, b) => (b.weekStart > a.weekStart ? b : a)).days;
}

/** A changed goal starts the following Monday, so it can't alter this week. */
export function changeGoal(goals: Goal[], today: string, days: number): Goal[] {
  const next = addDays(weekStart(today), 7);
  return [...goals.filter((g) => g.weekStart !== next), { weekStart: next, days }];
}

/** Weeks in a row that met the goal. The current week adds to the streak but never breaks it. */
export function weekStreak(logs: Log[], goals: Goal[], today: string): number {
  const met = (start: string) => activeDays(logs, start) >= goalFor(goals, start);
  let week = weekStart(today);
  let streak = met(week) ? 1 : 0;
  for (week = addDays(week, -7); met(week); week = addDays(week, -7)) streak++;
  return streak;
}

/** Only today and yesterday can be logged, once per activity. */
export function addLog(logs: Log[], activity: Activity, date: string, today: string): Log[] {
  if (date !== today && date !== addDays(today, -1)) return logs;
  if (logs.some((l) => l.activity === activity && l.date === date)) return logs;
  return [...logs, { activity, date }];
}

export function removeLog(logs: Log[], activity: Activity, date: string): Log[] {
  return logs.filter((l) => l.activity !== activity || l.date !== date);
}

/** What "something else" was. Optional. */
export function setNote(logs: Log[], activity: Activity, date: string, note: string): Log[] {
  return logs.map((l) => (l.activity === activity && l.date === date ? { ...l, note } : l));
}
