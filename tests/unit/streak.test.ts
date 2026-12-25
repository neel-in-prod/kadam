import { describe, expect, it } from "vitest";
import { activeDays, addDays, addLog, dayStreak, minutesOn, removeLatest, todayInIndia, weekStart } from "@/lib/streak";
import type { Activity, Log } from "@/lib/types";

// 2026-12-21 is a Monday.
const MON = "2026-12-21";
const FRI = "2026-12-25";
let at = 0;
const log = (date: string, minutes = 10, activity: Activity = "walk"): Log => ({ at: ++at, activity, date, minutes });
const days = (start: string, count: number) => Array.from({ length: count }, (_, i) => log(addDays(start, i)));

describe("dates", () => {
  it("changes day at midnight in India, not UTC", () => {
    expect(todayInIndia(new Date("2026-12-25T18:29:59Z"))).toBe("2026-12-25");
    expect(todayInIndia(new Date("2026-12-25T18:30:00Z"))).toBe("2026-12-26");
  });

  it("starts weeks on Monday, including across a new year", () => {
    expect(weekStart(MON)).toBe(MON);
    expect(weekStart("2026-12-27")).toBe(MON);
    expect(weekStart("2027-01-01")).toBe("2026-12-28");
  });
});

describe("logging", () => {
  it("adds up several walks in a day", () => {
    const logs = [log(FRI, 2), log(FRI, 5), log(FRI, 9), log(FRI, 20, "yoga"), log(MON, 30)];
    expect(minutesOn(logs, FRI, "walk")).toBe(16);
    expect(minutesOn(logs, FRI)).toBe(36);
    expect(activeDays(logs, MON)).toBe(2);
  });

  it("accepts today and yesterday only", () => {
    expect(addLog([], log(addDays(FRI, -1)), FRI)).toHaveLength(1);
    expect(addLog([], log(addDays(FRI, -2)), FRI)).toHaveLength(0);
    expect(addLog([], log(addDays(FRI, 1)), FRI)).toHaveLength(0);
  });

  it("undoes only the latest entry of that activity and day", () => {
    const [first, second, yoga] = [log(FRI, 5), log(FRI, 20), log(FRI, 10, "yoga")];
    expect(removeLatest([first, second, yoga], "walk", FRI)).toEqual([first, yoga]);
    expect(removeLatest([first], "walk", MON)).toEqual([first]);
  });
});

describe("streak", () => {
  it("starts at zero and counts any activity, however short", () => {
    expect(dayStreak([], FRI)).toBe(0);
    expect(dayStreak([log(FRI, 5)], FRI)).toBe(1);
  });

  it("counts active days, not entries", () => {
    expect(dayStreak([log(FRI), log(FRI), log(FRI, 5, "yoga")], FRI)).toBe(1);
  });

  it("continues through 3 rest days in a week", () => {
    expect(dayStreak([...days("2026-12-14", 4), ...days(MON, 2)], FRI)).toBe(6);
  });

  it("restarts after a week with 4 rest days", () => {
    expect(dayStreak([...days("2026-12-07", 7), ...days("2026-12-14", 3), ...days(MON, 2)], FRI)).toBe(2);
  });

  it("restarts after an empty week", () => {
    expect(dayStreak([...days("2026-12-07", 7), ...days(MON, 1)], FRI)).toBe(1);
  });

  it("is not ended by an unfinished current week", () => {
    expect(dayStreak(days("2026-12-14", 5), "2026-12-27")).toBe(5);
    expect(dayStreak(days("2026-12-14", 5), "2026-12-28")).toBe(0);
  });

  it("does not punish starting, or restarting, midweek", () => {
    const saturday = "2026-12-19";
    expect(dayStreak([log(saturday), ...days(MON, 2)], FRI)).toBe(3);
    expect(dayStreak([...days("2026-11-30", 5), log(saturday), ...days(MON, 2)], FRI)).toBe(3);
    // Starting on Monday and stopping after 2 days is still a break.
    expect(dayStreak([...days("2026-12-14", 2), ...days(MON, 2)], FRI)).toBe(2);
  });
});
