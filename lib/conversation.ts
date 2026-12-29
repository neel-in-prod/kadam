import {
  addDays, addLog, COUNTDOWN_MS, minutesOn, ringDays, ringsInWeek, streakStatus, weekDates, weekStart,
} from "./streak";
import { GUIDES, type Guide } from "./guides";
import { ACTIVITIES, type Activity, type Log, type State } from "./types";

export const INTENTS = [
  "log", "correct", "undo", "start", "time", "days", "steps", "suggest", "yesterday_screen", "settings_screen",
  "videos", "groups", "rest", "health", "hello", "no", "help",
] as const;
/** What someone wants a guided video for, and the one Kadam suggests. Kept here so the AI can't choose or invent advice. */
export const PARTS = {
  knees: { exercise: "seated-knee-extensions" },
  legs: { exercise: "chair-squats", yoga: "triangle-pose" },
  hips: { exercise: "leg-lifts" },
  back: { yoga: "child-pose" },
  shoulders: { exercise: "gentle-stretching" },
  arms: { exercise: "arm-raises" },
  stomach: { yoga: "wind-releasing-pose" },
  balance: { exercise: "marching-in-place", yoga: "mountain-pose" },
  relaxing: { yoga: "corpse-pose" },
} satisfies Record<string, { exercise?: Guide["id"]; yoga?: Guide["id"] }>;
export type Part = keyof typeof PARTS;
export const PERIODS = ["today", "yesterday", "week", "all"] as const;

/** One activity the person spoke of. `minutes` is null when they didn't say. */
export type Entry = { activity: Activity; minutes: number | null; day: "today" | "yesterday"; note: string };

/** What Sarvam-105B understood. It never decides numbers or wording. */
export type Heard = {
  text: string;
  intent: (typeof INTENTS)[number] | "leaderboard" | "silence";
  entries: Entry[];
  activity: Activity | null;
  period: (typeof PERIODS)[number];
  /** The guided video they named. */
  guide?: Guide["id"] | null;
  /** What they want a yoga pose or exercise for. */
  part?: Part | null;
};

type Greeting = "welcome" | "hello";
type Plain =
  | "welcome" | "hello" | "undone" | "nothingToUndo" | "yesterdayScreen" | "settingsScreen"
  | "videos" | "groups" | "rest" | "health" | "no" | "help" | "silence";

/** A reply, as facts. messages/replies.ts turns it into a sentence. */
export type Say =
  | { key: Exclude<Plain, Greeting> }
  | { key: Greeting; name?: string }
  | { key: "added"; done: Omit<Entry, "note">[]; left: number | null }
  | { key: "started"; activity: Activity; minutes: number | null }
  | { key: "timeUp"; activity: Activity; minutes: number; left: number }
  | { key: "time"; activity: Activity | null; period: Heard["period"]; minutes: number; active: boolean }
  | { key: "days"; week: number; streak: number }
  | { key: "steps"; minutes: number; steps: number }
  | { key: "suggest"; activity: Activity; left: number }
  | { key: "guide"; guide: Guide["id"] }
  | { key: "try"; part: Part }
  | ({ key: "leaderboard" } & Standing);

/** Where this person is on the leaderboard. `place` is null without a streak, and `count` when it couldn't be loaded. */
export type Standing = { place: number | null; count: number | null };

export type Answer = {
  say: Say;
  change: Partial<State>;
  /** The entries just added, so Undo and corrections touch nothing else. */
  added: number[];
  /** Kadam asked something, so it listens again. */
  ask: boolean;
  open?: "yesterday" | "settings" | "explore" | "community" | "leaderboard" | Guide["id"];
};

/**
 * True for "Show me the leaderboard" and "What is my rank?". Found by its words and not by Sarvam-105B,
 * because one more intent in its instructions made it fail on "I am doing yoga for 10 mins".
 */
export function asksForLeaderboard(text: string): boolean {
  const words = text.replace(/[\u200b-\u200d]/g, ""); // invisible joiners, which vary in Kannada
  return [
    /leader ?board|\brank(ing)?\b|\bwhat.* my (place|position)\b/i,
    /लीडर ?बोर्ड|र[ैे]ंक|मेरा स्थान|(किस|कौन ?से|कितने) नंबर पर/,
    /ಲೀಡರ್ ?ಬೋರ್ಡ್|ರ್ಯಾಂಕ್|ನನ್ನ ಸ್ಥಾನ|ಎಷ್ಟನೇ ಸ್ಥಾನ/,
    /र(ॅ|ँ|ॅं|अँ)क|माझ[ाें]+ (स्थान|क्रमांक|नंबर)|कितव्या (नंबर|क्रमांक|स्थान)/,
    /લીડર ?બોર્ડ|ર[ેૅ]([ંઁ]|ન્)ક|માર(ું|ો) (સ્થાન|ક્રમ|નંબર)|કેટલામા (નંબર|ક્રમ|સ્થાન)/,
  ].some((pattern) => pattern.test(words));
}

/**
 * True for "I am walking for 15 minutes." Sarvam-105B often takes it as already done when it ends with a full stop,
 * which Saaras adds. "I am walking since morning" is left to the model.
 */
export function isDoingNow(text: string): boolean {
  return /\bI(['’]m| am) (now |just )?(walking|doing|playing|cycling|exercising|going)\b/i.test(text) && !/\b(since|yesterday|did|walked|played|cycled|done|finished)\b/i.test(text);
}

/** Decides what to do and say, using only the entries on this phone. Only the leaderboard comes from the server. */
export function answer(
  state: State, heard: Heard, lastAdded: number[], today: string, now: number, standing: Standing = { place: null, count: null },
): Answer {
  const reply = (say: Say, more: Partial<Answer> = {}): Answer => ({ say, change: {}, added: [], ask: false, ...more });
  const yesterday = addDays(today, -1);
  const left = (logs: Log[]) => Math.max(0, state.goal - minutesOn(logs, today));

  // "Tell me an exercise for my knees" opens a fixed suggestion.
  if (heard.part && (heard.intent === "suggest" || (!heard.guide && ["start", "videos"].includes(heard.intent))) && !heard.entries[0]?.minutes) {
    const { yoga, exercise }: { yoga?: Guide["id"]; exercise?: Guide["id"] } = PARTS[heard.part];
    const guide = ((heard.activity ?? heard.entries[0]?.activity) === "yoga" ? (yoga ?? exercise) : (exercise ?? yoga))!;
    return reply({ key: "try", part: heard.part }, { open: guide });
  }

  // "Let us do Surya Namaskar now" opens its video. With minutes, they want the countdown instead.
  if (heard.guide && ["start", "videos", "help"].includes(heard.intent) && !heard.entries[0]?.minutes) {
    return reply({ key: "guide", guide: heard.guide }, { open: heard.guide });
  }

  switch (heard.intent) {
    case "log":
    case "correct": {
      if (!heard.entries.length) return reply({ key: "help" });
      const kept = heard.intent === "correct" ? withoutCorrected(state.logs, heard.entries, lastAdded) : state.logs;
      // "20 minutes", said after adding something for yesterday, is about yesterday.
      const replaced = state.logs.filter((l) => !kept.includes(l));
      const wasYesterday = replaced.length > 0 && replaced.every((l) => l.date === yesterday && !l.minutes);
      const entries = heard.entries.map((e): Entry => (wasYesterday ? { ...e, day: "yesterday" } : e));
      const new_ = entries.map((e, i): Log => ({
        at: now + i,
        activity: e.activity,
        date: e.day === "today" ? today : yesterday,
        minutes: e.minutes ?? 0,
        ...(e.activity === "other" && e.note && { note: e.note }),
      }));
      const logs = new_.reduce((all, log) => addLog(all, log, today), kept);
      const done = entries.map(({ activity, minutes, day }) => ({ activity, minutes, day }));
      const forToday = done.filter((d) => d.day === "today");
      return reply(
        { key: "added", done, left: forToday.length ? left(logs) : null },
        {
          change: { logs },
          added: [...lastAdded.filter((at) => heard.intent === "correct" && kept.some((l) => l.at === at)), ...new_.map((l) => l.at)],
          ask: done.some((d) => d.minutes === null),
        },
      );
    }
    case "undo": {
      if (!lastAdded.length) return reply({ key: "nothingToUndo" });
      return reply({ key: "undone" }, { change: { logs: state.logs.filter((l) => !lastAdded.includes(l.at)) } });
    }
    case "start": {
      const activity = heard.entries[0]?.activity ?? heard.activity;
      if (!activity) return reply(suggest(state, today));
      const note = activity === "other" ? (heard.entries[0]?.note ?? "") : "";
      const minutes = heard.entries[0]?.minutes ?? null;
      const timer = { activity, startedAt: now + COUNTDOWN_MS, note, ...(minutes && { minutes }) };
      return reply({ key: "started", activity, minutes }, { change: { timer } });
    }
    case "time": {
      const { activity, period } = heard;
      const dates = { today: [today], yesterday: [yesterday], week: weekDates(weekStart(today)), all: null }[period];
      const logs = state.logs.filter((l) => (!dates || dates.includes(l.date)) && (!activity || l.activity === activity));
      const minutes = logs.reduce((sum, l) => sum + l.minutes, 0);
      return reply({ key: "time", activity, period, minutes, active: logs.length > 0 });
    }
    case "days":
      return reply({ key: "days", week: ringsInWeek(ringDays(state), weekStart(today)), streak: streakStatus(ringDays(state), today).streak });
    case "steps":
      return reply({
        key: "steps",
        minutes: minutesOn(state.logs, today),
        steps: state.logs.reduce((sum, l) => sum + (l.date === today ? (l.steps ?? 0) : 0), 0),
      });
    case "suggest":
      return reply(suggest(state, today), { ask: true });
    case "yesterday_screen":
      return reply({ key: "yesterdayScreen" }, { open: "yesterday" });
    case "settings_screen":
      return reply({ key: "settingsScreen" }, { open: "settings" });
    case "videos":
      return reply({ key: "videos" }, { open: "explore" });
    case "groups":
      return reply({ key: "groups" }, { open: "community" });
    case "leaderboard":
      return reply({ key: "leaderboard", ...standing }, { open: "leaderboard" });
    case "hello":
      return reply({ key: "hello" }, { ask: true });
    default:
      return reply({ key: heard.intent });
  }

  /** The usual activity done longest ago, so days vary. Never a new or harder one. */
  function suggest(s: State, date: string): Say {
    const last = (a: Activity) => s.logs.reduce((max, l) => (l.activity === a && l.date > max ? l.date : max), "");
    const usual = s.activities.filter((a) => a !== "other");
    const activity = usual.length ? usual.reduce((a, b) => (last(b) < last(a) ? b : a)) : "walk";
    return { key: "suggest", activity, left: Math.max(0, s.goal - minutesOn(s.logs, date)) };
  }
}

/** "No, 20 minutes" replaces that activity. "No, it was yoga" replaces whatever was added. */
function withoutCorrected(logs: Log[], entries: Entry[], lastAdded: number[]): Log[] {
  const last = logs.filter((l) => lastAdded.includes(l.at));
  const same = last.filter((l) => entries.some((e) => e.activity === l.activity));
  const wrong = same.length ? same : last;
  return logs.filter((l) => !wrong.includes(l));
}

const PLAIN: Plain[] = [
  "welcome", "hello", "undone", "nothingToUndo", "yesterdayScreen", "settingsScreen",
  "videos", "groups", "rest", "health", "no", "help", "silence",
];

/** A greeting with the person's name, unless it has more than letters. The name is the only free text Kadam can be made to speak. */
export function greet(key: Greeting, name: string): Say {
  return sayable(name) ? { key, name } : { key };
}

const sayable = (name: unknown) => typeof name === "string" && /^\p{L}[\p{L}\p{M}\u200c\u200d .'’-]{0,29}$/u.test(name);

/** Checks a reply sent to the server, so nobody can make it speak other text. */
export function readSay(json: string): Say | null {
  try {
    const s = JSON.parse(json);
    const activity = (a: unknown) => ACTIVITIES.includes(a as Activity);
    const count = (n: unknown) => Number.isInteger(n) && (n as number) >= 0 && (n as number) < 100_000;
    const ok =
      (PLAIN.includes(s.key) && (s.name === undefined || sayable(s.name))) ||
      (s.key === "added" &&
        (s.left === null || count(s.left)) &&
        s.done.length > 0 &&
        s.done.length <= 5 &&
        s.done.every((d: Omit<Entry, "note">) => activity(d.activity) && (d.minutes === null || count(d.minutes)) && ["today", "yesterday"].includes(d.day))) ||
      (s.key === "started" && activity(s.activity) && (s.minutes === null || count(s.minutes))) ||
      (s.key === "timeUp" && activity(s.activity) && count(s.minutes) && count(s.left)) ||
      (s.key === "time" && (s.activity === null || activity(s.activity)) && PERIODS.includes(s.period) && count(s.minutes)) ||
      (s.key === "days" && count(s.week) && count(s.streak)) ||
      (s.key === "steps" && count(s.minutes) && count(s.steps)) ||
      (s.key === "suggest" && activity(s.activity) && count(s.left)) ||
      (s.key === "guide" && GUIDES.some((g) => g.id === s.guide)) ||
      (s.key === "try" && Object.hasOwn(PARTS, s.part)) ||
      (s.key === "leaderboard" && (s.count === null ? s.place === null : count(s.count) && (s.place === null || (count(s.place) && s.place >= 1 && s.place <= s.count))));
    return ok ? s : null;
  } catch {
    return null;
  }
}
