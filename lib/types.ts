export type Lang = "en" | "hi" | "kn";

export const ACTIVITIES = ["walk", "yoga", "badminton", "table_tennis", "cycling", "exercise", "other"] as const;
export type Activity = (typeof ACTIVITIES)[number];

/** One entry. `date` is "YYYY-MM-DD" in Indian time; `at` is when it was added, and identifies it. */
export type Log = { at: number; activity: Activity; date: string; minutes: number; note?: string };

/** A running activity. Time is worked out from these moments, so locking the phone or reloading can't lose any. */
export type Timer = {
  activity: Activity;
  startedAt: number;
  note: string;
  /** How long the person said they would do it. The timer counts down from this, or up if they didn't say. */
  minutes?: number;
  /** When Pause was tapped, while it is paused. */
  pausedAt?: number;
  /** Total milliseconds of earlier pauses. */
  paused?: number;
};

export type State = {
  lang: Lang;
  name: string;
  activities: Activity[];
  /** Minutes a day that complete the Move Ring, chosen at setup. */
  goal: number;
  logs: Log[];
  timer?: Timer;
};
