import { describe, expect, it } from "vitest";
import {
  activeDays, addDays, addLog, changeGoal, goalFor, removeLog, setNote, todayInIndia, weekStart, weekStreak,
} from "@/lib/streak";
import type { Log } from "@/lib/types";

// 2026-12-21 is a Monday.
const MON = "2026-12-21";
const FRI = "2026-12-25";
const goals = [{ weekStart: "2026-11-30", days: 4 }];
const days = (start: string, count: number): Log[] =>
  Array.from({ length: count }, (_, i) => ({ activity: "walk", date: addDays(start, i) }));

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
  it("ignores a second tap for the same activity and day", () => {
    const once = addLog([], "walk", FRI, FRI);
    expect(addLog(once, "walk", FRI, FRI)).toEqual(once);
  });

  it("accepts today and yesterday only", () => {
    expect(addLog([], "walk", addDays(FRI, -1), FRI)).toHaveLength(1);
    expect(addLog([], "walk", addDays(FRI, -2), FRI)).toHaveLength(0);
    expect(addLog([], "walk", addDays(FRI, 1), FRI)).toHaveLength(0);
  });

  it("undoes only the chosen activity", () => {
    const logs = addLog(addLog([], "walk", FRI, FRI), "yoga", FRI, FRI);
    expect(removeLog(logs, "walk", FRI)).toEqual([{ activity: "yoga", date: FRI }]);
  });

  it("notes what 'something else' was, on that day only", () => {
    const logs: Log[] = [{ activity: "other", date: MON }, { activity: "other", date: FRI }];
    expect(setNote(logs, "other", FRI, "Farm work")).toEqual([logs[0], { ...logs[1], note: "Farm work" }]);
  });

  it("counts several activities on one day as one active day", () => {
    const logs = addLog(addLog([], "walk", FRI, FRI), "yoga", FRI, FRI);
    expect(activeDays(logs, MON)).toBe(1);
  });
});

describe("streak", () => {
  it("is not broken by an unfinished current week", () => {
    expect(weekStreak([...days("2026-12-14", 4), ...days(MON, 1)], goals, FRI)).toBe(1);
  });

  it("adds the current week once its goal is met", () => {
    expect(weekStreak([...days("2026-12-14", 4), ...days(MON, 4)], goals, FRI)).toBe(2);
  });

  it("stops at a finished week that missed the goal", () => {
    expect(weekStreak([...days("2026-12-07", 7), ...days("2026-12-14", 3), ...days(MON, 4)], goals, FRI)).toBe(1);
  });

  it("is not harmed by a short first week", () => {
    expect(weekStreak([...days("2026-12-19", 1), ...days(MON, 4)], [{ weekStart: "2026-12-14", days: 4 }], FRI)).toBe(1);
  });

  it("drops back after Undo", () => {
    const logs = days(MON, 4);
    expect(weekStreak(removeLog(logs, "walk", logs[3].date), goals, FRI)).toBe(0);
  });
});

describe("goal", () => {
  it("changes from next Monday and leaves this week and the past alone", () => {
    const changed = changeGoal(goals, FRI, 6);
    expect(goalFor(changed, MON)).toBe(4);
    expect(goalFor(changed, "2026-12-28")).toBe(6);
    expect(goalFor(changeGoal(changed, FRI, 3), "2026-12-28")).toBe(3);
  });
});
