export type Lang = "en" | "hi" | "kn";

export const ACTIVITIES = ["walk", "yoga", "badminton", "table_tennis", "cycling", "other"] as const;
export type Activity = (typeof ACTIVITIES)[number];

/** One entry. `date` is "YYYY-MM-DD" in Indian time; `at` is when it was added, and identifies it. */
export type Log = { at: number; activity: Activity; date: string; minutes: number; note?: string };

/** A running activity. Time is worked out from `startedAt`, so locking the phone or reloading can't lose any. */
export type Timer = { activity: Activity; startedAt: number; note: string };

export type State = {
  lang: Lang;
  name: string;
  activities: Activity[];
  logs: Log[];
  timer?: Timer;
};
