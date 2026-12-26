import { existsSync, readdirSync } from "node:fs";
import { expect, test } from "vitest";
import { GUIDES } from "../../lib/guides";

test("every guide has a picture and a video in each language, and every folder is listed", () => {
  for (const { id } of GUIDES)
    for (const file of ["poster.jpg", "en.mp4", "hi.mp4", "kn.mp4"]) expect(existsSync(`public/guides/${id}/${file}`), `${id}/${file}`).toBe(true);
  expect(readdirSync("public/guides").filter((f) => f !== ".DS_Store").sort()).toEqual(GUIDES.map((g) => g.id).sort());
});
