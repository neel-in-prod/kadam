import { expect, test } from "vitest";
import { rank } from "@/lib/community";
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
