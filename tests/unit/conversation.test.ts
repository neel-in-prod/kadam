import { describe, expect, test } from "vitest";
import { answer, asksForLeaderboard, greet, isDoingNow, PARTS, readSay, type Entry, type Heard, type Part, type Say } from "@/lib/conversation";
import { GUIDES } from "@/lib/guides";
import { LANGS, type Log, type State } from "@/lib/types";
import { replyText } from "@/messages/replies";

const TODAY = "2026-12-26"; // Saturday
const NOW = 1_000_000;
const log = (at: number, activity: Log["activity"], minutes: number, date = TODAY): Log => ({ at, activity, date, minutes });
const state = (logs: Log[] = [], activities: State["activities"] = ["walk", "yoga"]): State => ({ lang: "en", name: "S", activities, goal: 10, logs });
const entry = (activity: Entry["activity"], minutes: number | null, day: Entry["day"] = "today", note = ""): Entry => ({ activity, minutes, day, note });
const heard = (intent: Heard["intent"], more: Partial<Heard> = {}): Heard => ({ text: "", intent, entries: [], activity: null, period: "today", ...more });
const run = (s: State, h: Heard, last: number[] = []) => answer(s, h, last, TODAY, NOW);

describe("adding by voice", () => {
  test("adds at once, counts the minutes and says what is left", () => {
    const a = run(state([log(1, "yoga", 2)]), heard("log", { entries: [entry("walk", 5)] }));
    expect(a.change.logs).toEqual([log(1, "yoga", 2), log(NOW, "walk", 5)]);
    expect(a).toMatchObject({ say: { key: "added", left: 3 }, added: [NOW], ask: false });
  });

  test("says when the ring is complete", () => {
    expect(run(state(), heard("log", { entries: [entry("walk", 30)] })).say).toMatchObject({ left: 0 });
  });

  test("asks for missing minutes, then the answer completes the same entry", () => {
    const first = run(state(), heard("log", { entries: [entry("yoga", 20), entry("walk", null)] }));
    expect(first.ask).toBe(true);
    const logs = first.change.logs!;
    const second = answer(state(logs), heard("correct", { entries: [entry("walk", 15)] }), first.added, TODAY, NOW + 100);
    expect(second.change.logs!.map((l) => [l.activity, l.minutes])).toEqual([["yoga", 20], ["walk", 15]]);
    expect(second.ask).toBe(false);
    const undone = answer(state(second.change.logs), heard("undo"), second.added, TODAY, NOW + 200);
    expect(undone.change.logs).toEqual([]);
  });

  test("a correction replaces the wrong activity but never older entries", () => {
    const old = log(1, "walk", 10);
    const a = run(state([old, log(2, "walk", 30)]), heard("correct", { entries: [entry("yoga", 30)] }), [2]);
    expect(a.change.logs).toEqual([old, log(NOW, "yoga", 30)]);
  });

  test("yesterday goes on yesterday, without a ring message", () => {
    const a = run(state(), heard("log", { entries: [entry("walk", 20, "yesterday")] }));
    expect(a.change.logs![0]).toMatchObject({ date: "2026-12-25", minutes: 20 });
    expect(a).toMatchObject({ say: { left: null }, ask: false });
  });

  test("asks how long yesterday's activity was, and the answer stays on yesterday", () => {
    const first = run(state([log(1, "yoga", 5)]), heard("log", { entries: [entry("walk", null, "yesterday")] }));
    expect(first.ask).toBe(true);
    expect(replyText("en", first.say)).toBe("I've added walking for yesterday. How many minutes of walking did you do?");
    const second = answer(state(first.change.logs), heard("correct", { entries: [entry("walk", 20)] }), first.added, TODAY, NOW + 100);
    expect(second.change.logs!.map((l) => [l.activity, l.date, l.minutes])).toEqual([["yoga", TODAY, 5], ["walk", "2026-12-25", 20]]);
    expect(second).toMatchObject({ say: { left: null }, ask: false });
  });

  test("the days in a reply are those with a complete ring", () => {
    const logs = [log(1, "walk", 5), { ...log(2, "walk", 10), date: "2026-12-25" }];
    expect(run(state(logs), heard("days")).say).toEqual({ key: "days", week: 1, streak: 1 });
  });

  test("keeps the person's words for something else", () => {
    const a = run(state(), heard("log", { entries: [entry("other", 60, "today", "Farm work")] }));
    expect(a.change.logs![0]).toMatchObject({ activity: "other", note: "Farm work" });
  });

  test("undo removes only what was just added by voice", () => {
    expect(run(state([log(1, "walk", 5), log(2, "yoga", 5)]), heard("undo"), [2]).change.logs).toEqual([log(1, "walk", 5)]);
    expect(run(state([log(1, "walk", 5)]), heard("undo"))).toMatchObject({ say: { key: "nothingToUndo" }, change: {} });
  });
});

test("what is left depends on the person's own goal", () => {
  const s = { ...state([log(1, "walk", 5)]), goal: 30 };
  expect(run(s, heard("log", { entries: [entry("yoga", 10)] })).say).toMatchObject({ left: 15 });
  expect(run(s, heard("suggest")).say).toMatchObject({ left: 25 });
});

describe("starting and asking", () => {
  test("asking for a group opens Community", () => {
    expect(run(state(), heard("groups"))).toMatchObject({ say: { key: "groups" }, open: "community" });
  });

  test("starts the timer", () => {
    const a = run(state(), heard("start", { entries: [entry("walk", null)] }));
    expect(a).toMatchObject({ say: { key: "started", activity: "walk" }, change: { timer: { activity: "walk", startedAt: NOW + 4000 } } });
    expect(a.change.timer).not.toHaveProperty("minutes");
  });

  test("counts down when they say how long", () => {
    const a = run(state(), heard("start", { entries: [entry("yoga", 10)] }));
    expect(a).toMatchObject({ say: { key: "started", activity: "yoga", minutes: 10 }, change: { timer: { activity: "yoga", minutes: 10 } } });
  });

  test("adds up only the period and activity asked about", () => {
    const s = state([log(1, "walk", 10, "2026-12-20"), log(2, "walk", 20, "2026-12-21"), log(3, "yoga", 5), log(4, "walk", 7)]);
    const minutes = (more: Partial<Heard>) => (run(s, heard("time", more)).say as Extract<Say, { key: "time" }>).minutes;
    expect(minutes({})).toBe(12);
    expect(minutes({ period: "week", activity: "walk" })).toBe(27);
    expect(minutes({ period: "all" })).toBe(42);
    expect(minutes({ period: "yesterday" })).toBe(0);
  });

  test("suggests the usual activity done longest ago", () => {
    const s = state([log(1, "walk", 5), log(2, "yoga", 5, "2026-12-20")], ["walk", "yoga", "other"]);
    expect(run(s, heard("suggest"))).toMatchObject({ say: { activity: "yoga", left: 5 }, ask: true, change: {} });
    expect(run(state([], ["other"]), heard("suggest")).say).toMatchObject({ activity: "walk" });
  });

  test("a health question changes nothing, even with an activity in it", () => {
    expect(run(state(), heard("health", { entries: [entry("walk", 20)] }))).toMatchObject({ say: { key: "health" }, change: {}, ask: false });
  });
});

test("naming a guided video opens it, without a timer or an entry", () => {
  const guide = "sun-salutation";
  for (const h of [heard("start", { guide, entries: [entry("yoga", null)] }), heard("videos", { guide }), heard("help", { guide })])
    expect(run(state(), h)).toMatchObject({ say: { key: "guide", guide }, open: guide, change: {}, ask: false });
  expect(run(state(), heard("log", { guide, entries: [entry("yoga", 10)] }))).toMatchObject({ say: { key: "added" } });
  expect(run(state(), heard("start", { guide, entries: [entry("yoga", 10)] })).change.timer).toMatchObject({ minutes: 10 });
  expect(run(state(), heard("health", { guide })).open).toBeUndefined();
});

test("a part of the body gets Kadam's own suggestion, never when they are unwell", () => {
  expect(run(state(), heard("suggest", { part: "knees" }))).toMatchObject({
    say: { key: "try", part: "knees" }, open: "seated-knee-extensions", change: {}, ask: false,
  });
  expect(run(state(), heard("suggest", { part: "legs" })).open).toBe("chair-squats");
  expect(run(state(), heard("suggest", { part: "legs", activity: "yoga" })).open).toBe("triangle-pose");
  expect(run(state(), heard("suggest", { part: "knees", activity: "yoga" })).open).toBe("seated-knee-extensions");
  expect(run(state(), heard("health", { part: "knees" }))).toMatchObject({ say: { key: "health" }, change: {} });
  expect(run(state(), heard("health", { part: "knees" })).open).toBeUndefined();
});

test("only Kadam's own replies can be spoken", () => {
  const good: Say[] = [
    { key: "hello" },
    { key: "hello", name: "ಸಾವಿತ್ರಿ" },
    { key: "added", done: [{ activity: "walk", minutes: null, day: "today" }], left: 5 },
    { key: "time", activity: null, period: "week", minutes: 0, active: true },
    { key: "guide", guide: "leg-lifts" },
    { key: "try", part: "knees" },
  ];
  for (const say of good) expect(readSay(JSON.stringify(say))).toEqual(say);
  const bad = ['{"key":"constructor"}', '{"key":"guide","guide":"say this"}', '{"key":"try","part":"constructor"}', '{"key":"started","activity":"say this"}', '{"key":"added","done":[],"left":1}', '{"key":"steps","minutes":"9 lakh"}', '{"key":"hello","name":"<happy>"}', '{"key":"hello","name":"Call 98450"}', `{"key":"hello","name":"${"a".repeat(31)}"}`, '{"key":"hello","name":5}', "nonsense"];
  for (const json of bad) expect(readSay(json)).toBeNull();
});

test("greets by name in every language, and without it if it can't be spoken", () => {
  const hello = (name: string) => LANGS.map((lang) => replyText(lang, greet("hello", name)).split("!")[0]);
  const names = ["Savitri", "सावित्री", "ಸಾವಿತ್ರಿ", "સાવિત્રી", "D'Souza", "M. K. Rao"];
  for (const name of names) {
    expect(hello(name)).toEqual([`Hello ${name}`, `नमस्ते ${name} जी`, `ನಮಸ್ಕಾರ ${name} ಅವರೇ`, `नमस्कार ${name}`, `નમસ્તે ${name} જી`]);
    for (const lang of LANGS) expect(replyText(lang, greet("welcome", name))).toContain(name);
  }
  expect(replyText("hi", greet("hello", "सावित्री जी"))).toBe("नमस्ते सावित्री जी! बताइए, आज आपने क्या किया?");
  expect(hello("Savitri 🌸")).toEqual(["Hello", "नमस्ते", "ನಮಸ್ಕಾರ", "नमस्कार", "નમસ્તે"]);
});

test("every reply reads as a full sentence in every language", () => {
  const says: Say[] = [
    { key: "added", done: [{ activity: "walk", minutes: 30, day: "today" }, { activity: "yoga", minutes: 1, day: "yesterday" }], left: 0 },
    { key: "suggest", activity: "yoga", left: 5 },
    { key: "days", week: 3, streak: 0 },
    { key: "started", activity: "yoga", minutes: 10 },
    { key: "started", activity: "other", minutes: null },
    { key: "timeUp", activity: "yoga", minutes: 10, left: 0 },
    ...Object.keys(PARTS).map((part): Say => ({ key: "try", part: part as Part })),
    ...GUIDES.map(({ id }): Say => ({ key: "guide", guide: id })),
  ];
  for (const lang of LANGS)
    for (const say of says) expect(replyText(lang, say)).not.toMatch(/undefined|null|NaN| {2}/);
  expect(replyText("en", says[0])).toBe(
    "I've added 30 minutes of walking and 1 minute of yoga for yesterday. Today's ring is complete, very good! Tell me again after your next one.",
  );
});

describe("the leaderboard by voice", () => {
  test("opens it and says the place, or why there is none", () => {
    const said = (place: number | null, count: number | null) => {
      const a = answer(state(), heard("leaderboard"), [], TODAY, NOW, { place, count });
      expect(a.open).toBe("leaderboard");
      expect(readSay(JSON.stringify(a.say))).toEqual(a.say);
      return replyText("en", a.say);
    };
    expect(said(3, 12)).toBe("You are 3rd of 12 on the leaderboard.");
    expect(said(null, 12)).toContain("you will get a place");
    expect(said(null, 0)).toContain("join a group");
    expect(said(1, 1)).toBe("Here is the leaderboard.");
    expect(said(null, null)).toBe("Here is the leaderboard.");
  });

  test("is recognised in every language, and not in other sentences", () => {
    const yes = [
      "Show me the leaderboard", "Open the leader board", "What is my rank?", "What's my position?", "mera rank kya hai",
      "लीडरबोर्ड दिखाओ", "लीडर बोर्ड खोलो", "मेरा रैंक क्या है?", "मेरी रैंक बताओ", "मैं कौन से नंबर पर हूँ?",
      "ಲೀಡರ್‌ಬೋರ್ಡ್ ತೋರಿಸಿ", "ಲೀಡರ್ ಬೋರ್ಡ್ ತೋರಿಸಿ", "ನನ್ನ ಸ್ಥಾನ ಎಷ್ಟು?", "ನನ್ನ ರ‍್ಯಾಂಕ್ ಎಷ್ಟು?", "ನನ್ನ ರ್ಯಾಂಕ್ ಏನು?",
      "लीडरबोर्ड दाखवा", "माझा नंबर कितवा आहे?", "मी कितव्या क्रमांकावर आहे?", "माझी रँक काय आहे?", "माझी रॅंक सांगा",
      "લીડરબોર્ડ બતાવો", "મારો નંબર કેટલામો છે?", "મારું સ્થાન કયું છે?", "હું કેટલામા નંબરે છું?", "મારો રેન્ક શું છે?", "મારો રૅન્ક કહો",
    ];
    const no = ["What is my streak?", "Show me the groups", "Frank and I walked", "एक ही जगह पर मार्च करना है", "ನಿಂತಲ್ಲೇ ನಡಿಗೆ", "इस हफ्ते मैंने कितने दिन किया?", "माझी साखळी किती दिवसांची आहे?", "जागेवर चालणे दाखवा", "મારો સિલસિલો કેટલા દિવસનો છે?", "એક જગ્યાએ ચાલવું બતાવો"];
    expect(yes.filter((s) => !asksForLeaderboard(s))).toEqual([]);
    expect(no.filter(asksForLeaderboard)).toEqual([]);
  });

  test("the server refuses impossible places", () => {
    for (const say of [{ place: 5, count: 3 }, { place: 0, count: 3 }, { place: 1, count: null }, { place: "1", count: 3 }]) {
      expect(readSay(JSON.stringify({ key: "leaderboard", ...say }))).toBeNull();
    }
  });
});

test("I am walking is about to happen, not done", () => {
  const yes = ["I am walking for 15 minutes.", "I'm walking for 20 minutes.", "I’m doing yoga", "I am now playing badminton for half an hour."];
  const no = ["I was walking for 15 minutes.", "I have been walking for 15 minutes.", "I walked for 15 minutes.", "I am walking since 15 minutes.", "I am back from a walk.", "I walked and now I am going home."];
  expect(yes.filter((s) => !isDoingNow(s))).toEqual([]);
  expect(no.filter(isDoingNow)).toEqual([]);
});

test("how many steps: today's counted steps, or an honest none", () => {
  const steps = (logs: State["logs"]) => {
    const { say } = answer({ ...state(), logs }, heard("steps"), [], TODAY, NOW);
    expect(readSay(JSON.stringify(say))).toEqual(say);
    return replyText("en", say);
  };
  const walk = { at: 1, activity: "walk", date: TODAY, minutes: 10 } as const;
  expect(steps([{ ...walk, steps: 1000 }, { ...walk, at: 2, steps: 200 }, { ...walk, at: 3, date: "2026-01-01", steps: 9 }])).toBe("I counted 1200 steps today.");
  expect(steps([walk])).toContain("haven't counted any today");
});
