import { expect, test } from "vitest";
import { isForeign, rank } from "@/lib/community";
import { community } from "@/messages/community";

const person = (name: string, streak: number) => ({ id: name, name, streak, groups: ["Walkers"], me: false });

test("equal streaks share a place, the next one is skipped, and no streak has no place", () => {
  const ranked = rank([person("Meena", 9), person("Zoya", 0), person("Savitri", 21), person("Asha", 9), person("Ramesh", 4), person("Bala", 0)]);
  expect(ranked.map((p) => [p.place, p.name])).toEqual([
    [1, "Savitri"], [2, "Asha"], [2, "Meena"], [4, "Ramesh"], [undefined, "Bala"], [undefined, "Zoya"],
  ]);
});

test("places read naturally in English", () => {
  expect([1, 2, 3, 4, 11, 12, 21, 22].map((n) => community.en.place(n, 30).split(" ")[2])).toEqual(["1st", "2nd", "3rd", "4th", "11th", "12th", "21st", "22nd"]);
});

test("a message is translated only for someone who may not read it", () => {
  // Hindi and Marathi share a script, so the sender's language decides.
  expect(isForeign("मी आज चालले", "mr", "hi")).toBe(true);
  expect(isForeign("मैं आज चली", "hi", "mr")).toBe(true);
  expect(isForeign("मी आज walk केला", "mr", "mr")).toBe(false);
  expect(isForeign("मैं आज चली", "hi", "hi")).toBe(false);
  expect(isForeign("मी आज चालले", "en", "mr")).toBe(false);
  expect(isForeign("હું આજે ચાલી", "gu", "gu")).toBe(false);
  expect(isForeign("હું આજે walk પર ગઈ", "gu", "gu")).toBe(false);
  for (const reader of ["en", "hi", "kn", "mr"] as const) expect(isForeign("હું આજે ચાલી", "gu", reader)).toBe(true);
  expect(isForeign("मी आज चालले", "mr", "gu")).toBe(true);
  expect(isForeign("Good morning", "en", "gu")).toBe(true);
  expect(isForeign("aaje hu chali", "gu", "en")).toBe(true);
  expect(isForeign("Good morning", "en", "en")).toBe(false);
  expect(isForeign("👍 20", "gu", "mr")).toBe(false);
});
