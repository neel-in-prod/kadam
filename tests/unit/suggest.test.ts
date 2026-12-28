import { expect, test } from "vitest";
import { inIndia } from "@/lib/community";
import { inLatin, suggestPlaces } from "@/lib/server/suggest";
import type { Lang } from "@/lib/types";

const areas = (typed: string, lang: Lang = "en") => suggestPlaces(typed, lang).map((p) => p.area);

test("one letter is enough, and big cities come first", () => {
  expect(areas("j")[0]).toBe("Jaipur");
  expect(areas("અ", "gu")[0]).toBe("અમદાવાદ");
  expect(areas("ಮೈ", "kn")[0]).toBe("ಮೈಸೂರು");
  expect(areas("पु", "mr")[0]).toBe("पुणे");
});

test("finds neighbourhoods, named with their city in the person's language", () => {
  expect(areas("jayana")).toContain("Jayanagar, Bengaluru");
  expect(areas("ಜಯನ", "kn")).toContain("ಜಯನಗರ, ಬೆಂಗಳೂರು");
  expect(areas("hazratg", "hi")).toContain("हज़रतगंज, लखनऊ");
});

test("finds a place whose name we have only in English, by its sound", () => {
  expect(inLatin("कोथरूड")).toBe("kothrud");
  expect(areas("જયાનગ", "gu").some((area) => area.startsWith("Jayanagar"))).toBe(true);
});

test("old names work, spaces and accents don't matter, and nonsense finds nothing", () => {
  expect(areas("Bombay")[0]).toBe("Mumbai");
  expect(areas("  BENGAL")[0]).toBe("Bengaluru");
  expect(areas("हजरतग", "hi")).toEqual(areas("हज़रतग", "hi"));
  expect(areas("zzzz")).toEqual([]);
  expect(areas("|")).toEqual([]);
});

test("offers at most 6, each once, all in India", () => {
  for (const typed of ["a", "s", "indira nagar", "gandhi"]) {
    const places = suggestPlaces(typed, "en");
    expect(places.length).toBeLessThanOrEqual(6);
    expect(new Set(places.map((p) => p.area + p.detail)).size).toBe(places.length);
    expect(places.every(inIndia)).toBe(true);
  }
});
