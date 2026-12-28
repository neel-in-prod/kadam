import { expect, test } from "vitest";
import { answer, readSay, type Heard } from "@/lib/conversation";
import { distance, milestones, plantGrowth } from "@/lib/progress";
import { addDays } from "@/lib/streak";
import type { Log, State } from "@/lib/types";
import { replyText } from "@/messages/replies";

const today = "2026-12-29"; // Tuesday
const walk: Log = { date: today, at: 1, activity: "walk", steps: 2080, pace: 104, minutes: 20 };
const logs: Log[] = [
  walk,
  { ...walk, at: 2, date: "2026-12-28" },
  { ...walk, at: 3, date: "2026-12-27" },
  { date: today, at: 4, activity: "yoga", minutes: 5 },
];

function ask(period: Heard["period"], diary = logs, intent: Heard["intent"] = "progress") {
  const state: State = { activities: ["walk"], name: "S", lang: "en", goal: 30, logs: diary };
  const result = answer(state, { intent, period, activity: null, text: "", entries: [] }, [], today, 1);
  expect(result.change).toEqual({});
  expect(readSay(JSON.stringify(result.say))).toEqual(result.say);
  return result.say;
}

test("distance uses metres for short walks and rounds once for kilometres", () => {
  expect(distance(500)).toEqual({ value: 350, km: false });
  expect(distance(2080)).toEqual({ value: 1.46, km: true });
});

test("progress is local, period-specific and spoken in all three languages", () => {
  expect(ask("today")).toMatchObject({ minutes: 25, steps: 2080, days: 1 });
  expect(ask("yesterday", logs, "steps")).toMatchObject({ minutes: 20, steps: 2080 });
  expect(ask("all")).toMatchObject({ days: 3, minutes: 65 });
  const week = ask("week");
  expect(week).toMatchObject({ days: 2, minutes: 45, steps: 4160, complete: true });
  for (const lang of ["en", "hi", "kn"] as const) expect(replyText(lang, week)).toContain("2.91");
  expect(readSay(JSON.stringify({ ...week, steps: "speak this" }))).toBeNull();
  expect(readSay(JSON.stringify({ ...week, period: "unknown" }))).toBeNull();
});

test("partial walks and empty diaries do not produce distance estimates", () => {
  expect(ask("today", [walk, { ...walk, pace: undefined }])).toMatchObject({ complete: false });
  expect(replyText("en", ask("week", []))).toContain("no activity");
});

test("plant counts unique active dates even across rest days and recalculates after undo", () => {
  expect(plantGrowth(logs)).toEqual({ days: 3, stage: 2, remaining: 4 });
  expect(plantGrowth(logs.slice(1, 3)).stage).toBe(1);
  milestones.forEach((days, stage) => {
    const diary = Array.from({ length: days }, (_, i) => ({ ...walk, date: addDays(today, -2 * i) }));
    expect(plantGrowth(diary).stage).toBe(stage);
  });
});
