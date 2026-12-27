"use client";

import { useSyncExternalStore } from "react";
import type { Position } from "./community";

/** Where to look for groups, kept on this phone. It has an `area` if the person searched for one instead of sharing. */
export type Near = Position & { area?: string };

const KEY = "kadam.near";
const listeners = new Set<() => void>();
let cachedText: string | null = null;
let cached: Near | null = null;

function read(): Near | null {
  const text = localStorage.getItem(KEY);
  if (text !== cachedText) {
    cachedText = text;
    cached = text ? (JSON.parse(text) as Near) : null;
  }
  return cached;
}

export function saveNear(near: Near | null) {
  if (near) localStorage.setItem(KEY, JSON.stringify(near));
  else localStorage.removeItem(KEY);
  listeners.forEach((l) => l());
}

/** undefined while loading, null before the person has shared or searched. */
export const useNear = () =>
  useSyncExternalStore<Near | null | undefined>((l) => (listeners.add(l), () => listeners.delete(l)), read, () => undefined);

/** About a kilometre, so the exact spot never leaves the phone. */
const rounded = (degrees: number) => Math.round(degrees * 100) / 100;

/** Where the phone is. Fails if the person says no, or the phone can't tell. */
export const locate = () =>
  new Promise<Position>((resolve, reject) => {
    if (!navigator.geolocation) return reject();
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ lat: rounded(coords.latitude), lon: rounded(coords.longitude) }),
      reject,
      { timeout: 10_000, maximumAge: 600_000 },
    );
  });

/** Follows someone who shared their location, without ever opening the phone's question by itself. */
export async function refreshNear() {
  const near = read();
  if (!near || near.area) return;
  const allowed = await navigator.permissions?.query({ name: "geolocation" }).catch(() => null);
  if (allowed?.state !== "granted") return;
  const now = await locate().catch(() => null);
  if (now && read() === near && (now.lat !== near.lat || now.lon !== near.lon)) saveNear(now);
}
