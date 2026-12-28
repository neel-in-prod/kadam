export const LANGS = ["en", "hi", "kn", "mr", "gu"] as const;
export type Lang = (typeof LANGS)[number];

export const ACTIVITIES = ["walk", "yoga", "badminton", "table_tennis", "cycling", "exercise", "other"] as const;
export type Activity = (typeof ACTIVITIES)[number];

/** One entry. `date` is "YYYY-MM-DD" in Indian time; `at` is when it was added, and identifies it. */
export type Log = { at: number; activity: Activity; date: string; minutes: number; note?: string;
  /** Counted during a walk, if the phone could. */
  steps?: number;
  /** Steps a minute. Missing when some steps were. */
  pace?: number;
};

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
  /** Steps so far, how far into the walk the sensor was last heard (ms), and whether it was silent for a part. */
  walk?: { steps: number; seen: number; missed?: true };
};

/** The longest daily goal, 5 hours. */
export const MAX_GOAL = 300;

export type State = {
  lang: Lang;
  name: string;
  activities: Activity[];
  /** Minutes a day that complete the Move Ring, chosen at setup. */
  goal: number;
  /** Goals used before, oldest first, each with the last day it counted for. */
  oldGoals?: { until: string; goal: number }[];
  logs: Log[];
  timer?: Timer;
  /** The walk just finished, by its `at`, until its result is closed. */
  result?: number;
};
