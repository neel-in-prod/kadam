import { expect, test } from "vitest";
import { answer } from "@/lib/conversation";
import { understand } from "@/lib/sarvam";
import { LANGS } from "@/lib/types";
import { examples } from "@/messages/examples";
import { GUIDES } from "@/lib/guides";

// Everything the mic suggests saying must open a video. Uses credits, like understand.test.ts.
const CASES = LANGS.flatMap((lang) => examples(lang).map((said) => ({ lang, said, guide: GUIDES.find((g) => said.includes(g.name[lang]))?.id })));
const state = { lang: "en" as const, name: "Asha", activities: ["walk" as const], goal: 10, logs: [] };

let turn = 0;

test.concurrent.each(CASES)("$lang: $said", async ({ said, guide }) => {
  await new Promise((r) => setTimeout(r, turn++ * 1200));
  const heard = await understand(said, []);
  const { open } = answer(state, heard, [], "2026-12-28", 0);
  expect(open && GUIDES.some((g) => g.id === open), JSON.stringify(heard)).toBe(true);
  if (guide) expect(open).toBe(guide);
}, 400_000);
