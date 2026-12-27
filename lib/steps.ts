import { elapsed } from "./streak";
import type { Timer } from "./types";

/** Longest silence from the motion sensor that still counts as watching the whole walk. */
const GAP_MS = 5000;
/** Steps in a row before any count, so picking up the phone isn't a walk. */
const STEPS_IN_A_ROW = 6;
const FASTEST_MS = 300;
const SLOWEST_MS = 2000;

/**
 * Finds steps in the phone's movement. Give it the total acceleration in m/s² at each moment (ms), and it
 * returns how many steps that adds. Each step is one rise and fall around the phone's resting weight.
 */
export function stepCounter(): (acceleration: number, now: number) => number {
  let last: number | undefined;
  let rest = 0;
  let smooth = 0;
  let peak = 0; // highest point of the rise we are in, or 0
  let usual = 0; // how strong this person's steps are
  let steppedAt = -Infinity;
  let row = 0;

  return (acceleration, now) => {
    if (last === undefined || now - last > SLOWEST_MS) {
      rest = smooth = acceleration;
      peak = usual = row = 0;
      last = now;
      return 0;
    }
    const seconds = (now - last) / 1000;
    last = now;
    rest += (acceleration - rest) * (1 - Math.exp(-seconds / 0.8));
    smooth += (acceleration - smooth) * (1 - Math.exp(-seconds / 0.08));
    const move = smooth - rest;

    if (move > Math.max(0.35, usual * 0.4)) peak = Math.max(peak, move);
    if (!peak || move > 0) return 0;

    const strength = peak;
    peak = 0;
    const since = now - steppedAt;
    if (since < FASTEST_MS) return 0;
    steppedAt = now;
    if (since > SLOWEST_MS) {
      row = 1;
      usual = strength;
      return 0;
    }
    usual += (strength - usual) * 0.2;
    row++;
    return row < STEPS_IN_A_ROW ? 0 : row === STEPS_IN_A_ROW ? STEPS_IN_A_ROW : 1;
  };
}

/** Adds steps to a running walk, and notes that some are missing if the sensor was silent, such as on a locked phone. */
export function addSteps(timer: Timer, steps: number, now: number): Timer {
  const { walk = { steps: 0, seen: 0 } } = timer;
  const seen = elapsed(timer, now);
  return { ...timer, walk: { steps: walk.steps + steps, seen, ...((walk.missed || seen - walk.seen > GAP_MS) && { missed: true }) } };
}

/** The steps and pace of a finished walk of this length. No pace if steps are missing, because it would be too low. */
export function walked({ walk }: Timer, length: number): { steps?: number; pace?: number } {
  if (!walk?.steps) return {};
  const whole = !walk.missed && length - walk.seen <= GAP_MS;
  return { steps: walk.steps, ...(whole && { pace: Math.round(walk.steps / (Math.max(length, walk.seen) / 60_000)) }) };
}
