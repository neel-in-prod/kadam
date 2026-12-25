import type { Activity, Log } from "./types";

/** Active days that keep a streak going, which leaves 3 rest days a week. */
export const DAYS_PER_WEEK = 4;
/** Minutes that complete the day's Move Ring. */
export const RING_MINUTES = 10;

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

/**
 * Counts active days. A finished week with too few of them ends the streak.
 * The current week never ends it, and a week in which the streak began only counts from its first active day.
 */
export function dayStreak(logs: Log[], today: string): number {
  if (!logs.length) return 0;
  const active = new Set(logs.map((l) => l.date));
  const first = logs.reduce((min, l) => (l.date < min ? l.date : min), today);
  const current = weekStart(today);
  let streak = 0;
  for (let week = weekStart(first); week < current; week = addDays(week, 7)) {
    const days = weekDates(week).map((d) => active.has(d));
    const count = days.filter(Boolean).length;
    const missedBeforeStart = streak ? 0 : days.indexOf(true);
    streak = count > 0 && count >= DAYS_PER_WEEK - missedBeforeStart ? streak + count : 0;
  }
  return streak + activeDays(logs, current);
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
