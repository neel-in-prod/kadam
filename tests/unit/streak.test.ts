import { describe, expect, it } from "vitest";
import {
  addDays, addLog, changeGoal, clock, elapsed, minutesOn, pauseOrResume, removeLatest, ringDays, ringsInWeek, streakEnds, streakStatus, timerLog, todayInIndia, weekStart,
} from "@/lib/streak";
import type { Activity, Log } from "@/lib/types";

// 2026-12-21 is a Monday.
const MON = "2026-12-21";
const FRI = "2026-12-25";
let at = 0;
const log = (date: string, minutes = 10, activity: Activity = "walk"): Log => ({ at: ++at, activity, date, minutes });
const days = (start: string, count: number) => Array.from({ length: count }, (_, i) => log(addDays(start, i)));

const rings = (logs: Log[], goal = 10) => ringDays({ logs, goal });
const dayStreak = (logs: Log[], today: string) => streakStatus(rings(logs), today).streak;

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
    expect(ringsInWeek(rings(logs), MON)).toBe(2);
    expect(ringsInWeek(rings(logs, 36), MON)).toBe(1);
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
  it("starts at zero and counts a day only once its ring is complete", () => {
    expect(dayStreak([], FRI)).toBe(0);
    expect(dayStreak([log(FRI, 9)], FRI)).toBe(0);
    expect(dayStreak([log(FRI, 0)], FRI)).toBe(0); // marked as done, without minutes
    expect(dayStreak([log(FRI, 9), log(FRI, 1, "yoga")], FRI)).toBe(1);
  });

  it("keeps the days already done when the goal changes, and measures today against the new one", () => {
    const logs = [...days("2026-12-14", 4), ...days(MON, 5)]; // 10 minutes a day
    const raised = changeGoal({ logs, goal: 10 }, 90, FRI);
    const streak = (goals: typeof raised, more: Log[] = []) => streakStatus(ringDays({ logs: [...logs, ...more], ...goals }), FRI).streak;
    expect(streak(raised)).toBe(8); // today's 10 of 90 minutes aren't a complete ring
    expect(streak(raised, [log(FRI, 80)])).toBe(9);
    expect(streak(changeGoal({ logs, ...raised }, 5, FRI))).toBe(9); // changed again on the same day
    const later = changeGoal({ logs, ...raised }, 20, "2026-12-30");
    expect(later.oldGoals).toEqual([{ until: "2026-12-24", goal: 10 }, { until: "2026-12-29", goal: 90 }]);
    expect(streak(later)).toBe(8);
  });

  it("counts days, not entries", () => {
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

describe("streak messages", () => {
  const lastWeek = days("2026-12-14", 5);
  const [SAT, SUN] = ["2026-12-26", "2026-12-27"];
  const needed = (thisWeek: Log[], today: string) => streakStatus(rings([...lastWeek, ...thisWeek]), today).needed;

  it("warns when at most one more rest day is left", () => {
    expect(needed(days(MON, 3), "2026-12-24")).toBe(0); // 4 days left for 1
    expect(needed(days(MON, 3), SAT)).toBe(1);
    expect(needed(days(MON, 3), SUN)).toBe(1);
    expect(needed([], "2026-12-23")).toBe(4); // 5 days left for 4
  });

  it("stays quiet when the week is safe, already lost, or there is no streak", () => {
    expect(needed(days(MON, 4), SUN)).toBe(0);
    expect(needed(days(MON, 1), SUN)).toBe(0);
    expect(streakStatus(rings([]), SUN).needed).toBe(0);
  });

  it("does not count today twice once it is logged", () => {
    expect(needed([...days(MON, 2), log(SAT)], SAT)).toBe(1);
    expect(needed([...days(MON, 2), log(SAT), log(SUN)], SUN)).toBe(0);
  });

  it("does not warn someone who started midweek and is safe", () => {
    expect(streakStatus(rings([log(FRI)]), SUN).needed).toBe(0);
  });

  it("remembers the best streak after a break", () => {
    expect(streakStatus(rings([...lastWeek, ...days(MON, 3)]), "2026-12-28")).toEqual({ streak: 0, best: 8, needed: 0 });
    const status = streakStatus(rings([...lastWeek, ...days(MON, 4)]), FRI);
    expect(status.best).toBe(status.streak);
  });
});

describe("timer", () => {
  const startedAt = Date.parse("2026-12-25T06:00:00Z");
  const timer = { activity: "walk" as const, startedAt, note: "" };
  const after = (seconds: number) => timerLog(timer, startedAt + seconds * 1000).minutes;

  it("rounds to the nearest minute, with at least 1 and at most 3 hours", () => {
    expect([5, 89, 90, 600, 5 * 3600].map(after)).toEqual([1, 1, 2, 10, 180]);
    expect(after(-60)).toBe(1); // the phone's clock was moved back
  });

  it("leaves out pauses, and never adds more than the person said", () => {
    const at = (s: number) => startedAt + s * 1000;
    const pausedOnce = pauseOrResume(pauseOrResume({ ...timer, minutes: 10 }, at(60)), at(660)); // 1 minute done, 10 paused
    expect(elapsed(pausedOnce, at(720))).toBe(120_000);
    const again = pauseOrResume(pausedOnce, at(780));
    expect(elapsed(again, at(9000))).toBe(180_000); // stands still
    expect(timerLog(again, at(9000)).minutes).toBe(3);
    expect(timerLog(pausedOnce, at(9000)).minutes).toBe(10);
    expect(timerLog({ ...timer, minutes: 240 }, at(240 * 60)).minutes).toBe(240);
  });

  it("belongs to the day it was started, even past midnight or finished days later", () => {
    const late = { ...timer, startedAt: Date.parse("2026-12-25T18:20:00Z") }; // 11:50 pm in India
    expect(timerLog(late, late.startedAt + 20 * 60_000)).toMatchObject({ date: FRI, minutes: 20 });
    expect(timerLog(late, late.startedAt + 72 * 3600_000).date).toBe(FRI);
  });

  it("shows minutes and seconds, and hours when needed", () => {
    expect([-5000, 0, 65_000, 3_600_000].map(clock)).toEqual(["0:00", "0:00", "1:05", "1:00:00"]);
  });
});

describe("the last day of a streak", () => {
  it("is this Sunday until the week has 4 complete rings, then next Sunday", () => {
    expect(streakEnds(rings(days(MON, 3)), FRI)).toBe("2026-12-27");
    expect(streakEnds(rings(days(MON, 4)), FRI)).toBe("2027-01-03");
  });

  it("matches the streak the phone would show, day by day", () => {
    for (const logs of [days(MON, 3), days(MON, 4), [log(FRI)], [...days("2026-12-14", 5), log(MON)]]) {
      const last = streakEnds(rings(logs), FRI);
      for (let day = FRI; day < "2027-01-20"; day = addDays(day, 1)) expect(dayStreak(logs, day) > 0, day).toBe(day <= last);
    }
  });
});
