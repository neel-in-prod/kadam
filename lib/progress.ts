import type { Log } from "./types";

export const milestones = [0, 1, 3, 7, 15, 30, 60, 100];

export function plantGrowth(logs: Log[]) {
  const days = new Set(logs.map(log => log.date)).size;
  const stage = milestones.findLastIndex(min => days >= min);
  const next = milestones[stage + 1];
  return { days, stage, remaining: next ? next - days : 0 };
}

// Approximate step length, independent of pace. No location data is collected.
export function distance(steps: number) {
  const metres = Math.round(steps * 0.7);
  return metres < 1000 ? { value: metres, km: false } : { value: Math.round(metres / 10) / 100, km: true };
}

export function progress(logs: Log[]) {
  const walks = logs.filter(l => l.activity === "walk");
  const steps = walks.reduce((sum, l) => sum + (l.steps ?? 0), 0);
  return {
    minutes: logs.reduce((sum, l) => sum + l.minutes, 0),
    days: new Set(logs.map(l => l.date)).size,
    steps,
    // pace is only saved when sensor coverage was complete.
    complete: steps > 0 && walks.every(l => l.steps && l.pace !== undefined),
  };
}
