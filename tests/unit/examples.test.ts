import { expect, test } from "vitest";
import { GUIDES } from "@/lib/guides";
import { PARTS } from "@/lib/conversation";
import { LANGS } from "@/lib/types";
import { examples } from "@/messages/examples";

test.each(LANGS)("%s: the mic suggests every video and part of the body once", (lang) => {
  const all = examples(lang);
  expect(new Set(all).size).toBe(GUIDES.length + Object.keys(PARTS).length);
  expect(all).toHaveLength(GUIDES.length + Object.keys(PARTS).length);
  for (const { name } of GUIDES) expect(all.some((e) => e.includes(name[lang]))).toBe(true);
});
