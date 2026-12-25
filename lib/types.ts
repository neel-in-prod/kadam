export type Lang = "en" | "hi" | "kn";

export const ACTIVITIES = ["walk", "yoga", "badminton", "table_tennis", "cycling", "other"] as const;
export type Activity = (typeof ACTIVITIES)[number];

/** All dates are "YYYY-MM-DD" in Indian time. */
export type Log = { activity: Activity; date: string; note?: string };
export type Goal = { weekStart: string; days: number };

export type State = {
  lang: Lang;
  name: string;
  activities: Activity[];
  goals: Goal[];
  logs: Log[];
};
