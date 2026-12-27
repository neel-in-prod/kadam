import { describe, expect, it } from "vitest";
import { addSteps, stepCounter, walked } from "@/lib/steps";
import { pauseOrResume, recentLogs, timerLog } from "@/lib/streak";
import type { Log, Timer } from "@/lib/types";

const HZ = 60;
/** The same noise every run. */
function noise() {
  let seed = 7;
  return () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 2;
}

/** Made-up movement: a bounce each step, a sharper heel strike, uneven left and right, and sensor noise. */
function count(seconds: number, perMinute: number, strength: number, hz = HZ) {
  const add = stepCounter();
  const random = noise();
  let steps = 0;
  for (let i = 0; i < seconds * hz; i++) {
    const phase = ((i / hz) * perMinute) / 60;
    const side = Math.floor(phase) % 2 ? 1 : 0.75;
    const wave = strength * side * (Math.sin(2 * Math.PI * phase) + 0.35 * Math.sin(4 * Math.PI * phase + 1));
    steps += add(9.8 + wave + 0.3 * random(), (i / hz) * 1000);
  }
  return steps;
}

describe("counting steps", () => {
  for (const [perMinute, strength] of [[60, 1.2], [80, 1.5], [100, 2], [120, 3], [140, 5]]) {
    it(`counts ${perMinute} steps a minute`, () => {
      expect(Math.abs(count(120, perMinute, strength) - perMinute * 2)).toBeLessThanOrEqual(perMinute * 0.04);
    });
  }

  it("works with a slow sensor", () => {
    expect(Math.abs(count(60, 100, 2, 20) - 100)).toBeLessThanOrEqual(5);
  });

  it("counts nothing when still, or when the phone is picked up", () => {
    expect(count(300, 0, 0)).toBe(0);
    const add = stepCounter();
    let steps = 0;
    for (let i = 0; i < 20 * HZ; i++) steps += add(9.8 + (i % (5 * HZ) < 20 ? 6 : 0), (i / HZ) * 1000);
    expect(steps).toBe(0);
  });
});

describe("a walk's steps and pace", () => {
  const start = Date.parse("2026-12-27T06:00:00Z");
  const timer: Timer = { activity: "walk", startedAt: start, note: "" };
  /** Hears the sensor every second from one second to another. */
  const hear = (t: Timer, from: number, to: number, steps = 2) => {
    for (let s = from; s <= to; s++) t = addSteps(t, steps, start + s * 1000);
    return t;
  };

  it("gives steps and pace", () => {
    expect(timerLog(hear(timer, 1, 600), start + 600_000)).toMatchObject({ minutes: 10, steps: 1200, pace: 120 });
  });

  it("gives no pace when the phone was locked in the middle or at the end", () => {
    const middle = timerLog(hear(hear(timer, 1, 60), 300, 600), start + 600_000);
    expect(middle.steps).toBe(722);
    expect(middle).not.toHaveProperty("pace");
    const end = timerLog(hear(timer, 1, 300), start + 600_000);
    expect(end.steps).toBe(600);
    expect(end).not.toHaveProperty("pace");
  });

  it("doesn't take a pause for a gap", () => {
    let t = pauseOrResume(hear(timer, 1, 60), start + 60_000);
    t = pauseOrResume(t, start + 3_660_000);
    expect(timerLog(hear(t, 3661, 3720), start + 3_720_000)).toMatchObject({ minutes: 2, steps: 240, pace: 120 });
  });

  it("never shows zero steps", () => {
    expect(walked(timer, 60_000)).toEqual({});
    expect(walked(hear(timer, 1, 60, 0), 60_000)).toEqual({});
  });

  it("lists the newest days first, whenever they were added", () => {
    const log = (at: number, date: string): Log => ({ at, date, activity: "yoga", minutes: 0 });
    const logs = [log(1, "2026-12-25"), log(2, "2026-12-27"), log(3, "2026-12-26"), log(4, "2026-12-27")];
    expect(recentLogs(logs, 3).map((l) => l.at)).toEqual([4, 2, 3]);
  });
});
