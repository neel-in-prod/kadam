import { expect, test, type Page } from "@playwright/test";
import type { Heard } from "../../lib/conversation";
import { LANGS, type Lang, type State } from "../../lib/types";
import { messages } from "../../messages";
import { community } from "../../messages/community";
import { examples } from "../../messages/examples";
import { replyText } from "../../messages/replies";

// Sarvam is replaced here, so these are free. npm run test:voice checks the real one.
const TODAY = "2026-12-26";
const nothing: Pick<Heard, "entries" | "activity" | "period"> = { entries: [], activity: null, period: "today" };
const walked = (minutes: number | null): Heard => ({
  ...nothing, text: "I walked", intent: "log", entries: [{ activity: "walk", minutes, day: "today", note: "" }],
});

/** Opens Home with Sarvam giving these answers in turn. Returns what was spoken and sent. */
async function open(page: Page, answers: Heard[], { lang = "en" as Lang, greeted = true, logs = [] as State["logs"] } = {}) {
  const spoken: string[] = [];
  const histories: string[] = [];
  await page.route(/\/api\/speak/, (route) => {
    const { key, name } = JSON.parse((new URL(route.request().url()).searchParams.get("say") ?? new URLSearchParams(route.request().postData()!).get("say"))!);
    spoken.push(name ? `${key} ${name}` : key);
    return route.fulfill({ status: 502 });
  });
  await page.route("**/api/voice", (route) => {
    histories.push(route.request().postData()!.match(/name="history"\r\n\r\n(.*)\r\n/)![1]);
    const next = answers.shift();
    return next ? route.fulfill({ json: next }) : route.fulfill({ status: 502 });
  });
  await page.clock.setFixedTime(new Date(`${TODAY}T06:00:00Z`));
  await page.goto("/");
  await page.evaluate(([state, day]) => {
    localStorage.setItem("kadam.v2", state);
    if (day) localStorage.setItem("kadam.greeted", day);
  }, [JSON.stringify({ lang, name: "Savitri", activities: ["walk", "yoga"], goal: 10, logs }), greeted ? TODAY : ""]);
  await page.reload();
  return { t: messages[lang], spoken, histories };
}

const mic = (page: Page) => page.locator(".mic");

/** Taps the mic, waits until it listens, then taps again to finish. */
async function speak(page: Page) {
  await mic(page).tap();
  await expect(mic(page)).toHaveClass(/listening/);
  await page.waitForTimeout(300);
  await mic(page).tap();
}

for (const lang of LANGS) {
  test(`${lang}: saying what you did adds it, completes the ring and can be undone`, async ({ page }) => {
    const { t, spoken } = await open(page, [walked(30)], { lang });
    await speak(page);
    const said = replyText(lang, { key: "added", done: [{ activity: "walk", minutes: 30, day: "today" }], left: 0 });
    await expect(page.getByText(said)).toBeVisible();
    await expect(page.getByText(t.ringDone(30))).toBeVisible();
    await expect(page.getByText(`1 ${t.streak}`)).toBeVisible();
    expect(spoken).toEqual(["added"]);
    await page.getByRole("button", { name: t.undo, exact: true }).first().tap();
    await expect(page.getByText(t.noStreak)).toBeVisible();
    await expect(page.getByText(replyText(lang, { key: "undone" }))).toBeVisible();
  });
}

test("Kadam asks for missing minutes, listens again and completes the same entry", async ({ page }) => {
  const { t, histories } = await open(page, [walked(null), { ...walked(20), text: "20 minutes", intent: "correct" }]);
  await speak(page);
  await expect(page.getByText("How many minutes of walking did you do?")).toBeVisible();
  await expect(mic(page)).toHaveClass(/listening/);
  await page.waitForTimeout(300);
  await mic(page).tap();
  await expect(page.getByText(t.ringDone(20))).toBeVisible();
  expect(JSON.parse(histories[1])[0].kadam).toContain("How many minutes");
  const logs = await page.evaluate(() => JSON.parse(localStorage.getItem("kadam.v2")!).logs);
  expect(logs).toHaveLength(1);
});

test("saying you are going starts the timer and tells you so", async ({ page }) => {
  const { t, spoken } = await open(page, [{ ...walked(null), intent: "start" }]);
  await speak(page);
  await expect(page.locator(".count")).toHaveText("3");
  await expect(page.getByRole("heading", { name: t.activity.walk })).toBeVisible();
  await page.clock.setFixedTime(new Date(`${TODAY}T06:00:04Z`));
  await expect(page.locator(".clock")).toHaveText("0:00");
  expect(spoken).toEqual(["started"]);
});

test("saying how long counts down, then adds it, tells you and goes Home", async ({ page }) => {
  const { t, spoken } = await open(page, [{ ...walked(10), text: "I am walking for 10 minutes", intent: "start" }]);
  const at = (time: string) => page.clock.setFixedTime(new Date(`${TODAY}T${time}Z`));
  await speak(page);
  for (const [time, text] of [["06:00:00", "3"], ["06:00:01", "2"], ["06:00:02", "1"], ["06:00:03", t.go]]) {
    await at(time);
    await expect(page.locator(".count")).toHaveText(text);
  }
  await at("06:00:04");
  await expect(page.locator(".clock")).toHaveText("10:00");
  await at("06:04:04");
  await expect(page.getByRole("timer")).toHaveText("6:00");
  await page.getByRole("button", { name: t.pause }).tap();
  await at("06:30:04");
  await page.getByRole("button", { name: t.resume }).tap();
  await expect(page.getByRole("timer")).toHaveText("6:00");
  await at("06:36:03");
  await expect(page.getByRole("timer")).toHaveText("0:01");
  await at("06:36:04");
  await expect(page.getByText(t.ringDone(10))).toBeVisible();
  await expect(page.getByRole("timer")).toBeHidden();
  expect(spoken).toEqual(["started", "timeUp"]);
});

test("a countdown that ended while the app was closed adds only the minutes said", async ({ page }) => {
  const { t } = await open(page, [{ ...walked(10), intent: "start" }]);
  await speak(page);
  await expect(page.getByRole("timer")).toBeVisible();
  await page.clock.setFixedTime(new Date(`${TODAY}T09:00:00Z`));
  await page.reload();
  await expect(page.getByText(t.ringDone(10))).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("kadam.v2")!).logs)).toHaveLength(1);
});

test("agreeing to Kadam's offer doesn't pass on its minutes, so the timer counts from zero", async ({ page }) => {
  const suggest: Heard = { ...nothing, text: "What should I do?", intent: "suggest" };
  const { histories } = await open(page, [suggest, { ...walked(null), text: "Yes", intent: "start" }]);
  await speak(page);
  await expect(page.getByText("10 minutes will complete your ring")).toBeVisible();
  await expect(mic(page)).toHaveClass(/listening/);
  await page.waitForTimeout(300);
  await mic(page).tap();
  await expect(page.locator(".count")).toHaveText("3");
  await page.clock.setFixedTime(new Date(`${TODAY}T06:00:04Z`));
  await expect(page.locator(".clock")).toHaveText("0:00");
  expect(JSON.parse(histories[1])[0].kadam).not.toMatch(/\d/);
});

test("asking for yesterday opens it", async ({ page }) => {
  const { t } = await open(page, [{ ...nothing, text: "I forgot yesterday", intent: "yesterday_screen" }]);
  await speak(page);
  await expect(page.getByRole("heading", { name: t.yesterdayTitle })).toBeVisible();
  await page.goBack();
  await expect(mic(page)).toBeVisible();
});

test("asking for a guided video opens its page, and it plays only after Start", async ({ page }) => {
  const { t, spoken } = await open(page, [{
    ...nothing, text: "Let us do Surya Namaskar now", intent: "start", guide: "sun-salutation",
    entries: [{ activity: "yoga", minutes: null, day: "today", note: "" }],
  }]);
  await speak(page);
  await expect(page.getByRole("heading", { name: "Sun Salutation" })).toBeVisible();
  await expect.poll(() => spoken).toEqual(["guide"]);
  const time = () => page.locator("video").evaluate((v: HTMLVideoElement) => v.currentTime);
  await page.waitForTimeout(1000);
  expect(await time()).toBe(0);
  await page.getByRole("button", { name: t.start, exact: true }).tap();
  await expect.poll(time).toBeGreaterThan(0.5);
  await page.getByRole("button", { name: t.back, exact: true }).tap();
  await expect(mic(page)).toBeVisible();
});

test("asking for a knee exercise opens the suggested video", async ({ page }) => {
  const { t, spoken } = await open(page, [{ ...nothing, text: "Tell me an exercise for my knees", intent: "suggest", part: "knees" }]);
  await speak(page);
  await expect(page.getByRole("heading", { name: "Seated Knee Extensions" })).toBeVisible();
  await expect(page.getByRole("button", { name: t.start, exact: true })).toBeVisible();
  await expect.poll(() => spoken).toEqual(["try"]);
});

test("greets by name on the first tap of the day only", async ({ page }) => {
  const { spoken, histories } = await open(page, [{ ...nothing, text: "How many days?", intent: "days" }, { ...nothing, text: "Bye", intent: "no" }], { greeted: false });
  await speak(page);
  await expect(page.getByText("You completed your ring on 0 days this week.")).toBeVisible();
  await speak(page);
  await expect(page.getByText(replyText("en", { key: "no" }))).toBeVisible();
  expect(spoken).toEqual(["hello Savitri", "days", "no"]);
  expect(histories.join()).not.toContain("Savitri");
});

test("when Sarvam is down, it says so and tapping still works", async ({ page }) => {
  const { t } = await open(page, []);
  await speak(page);
  await expect(page.getByText(t.voiceDown)).toBeVisible();
  await expect(mic(page)).toHaveClass(/idle/);
  await page.clock.setFixedTime(new Date(`${TODAY}T06:01:00Z`)); // past the double-tap guard
  await page.locator(".activity > button:first-child").first().tap();
  await expect(page.getByRole("timer")).toBeVisible();
});

for (const lang of LANGS) {
  test(`${lang}: says when today's talking is used up, and tapping still works`, async ({ page }) => {
    const { t } = await open(page, [], { lang });
    await page.route("**/api/voice", (route) => route.fulfill({ status: 429 }));
    await speak(page);
    await expect(page.getByText(t.voiceLimit)).toBeVisible();
    await page.clock.setFixedTime(new Date(`${TODAY}T06:01:00Z`)); // past the double-tap guard
    await page.locator(".activity > button:first-child").first().tap();
    await expect(page.getByRole("timer")).toBeVisible();
  });
}

test("explains a blocked microphone", async ({ page }) => {
  const { t } = await open(page, []);
  await page.evaluate(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("", "NotAllowedError"));
  });
  await mic(page).tap();
  await expect(page.getByText(t.micBlocked)).toBeVisible();
});

test("leaving Home while it listens turns the microphone off and adds nothing", async ({ page }) => {
  const { t, histories } = await open(page, [walked(30)]);
  await page.evaluate(() => {
    const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async (c) => ((window as unknown as { mic: MediaStream }).mic = await real(c));
  });
  await mic(page).tap();
  await expect(mic(page)).toHaveClass(/listening/);
  await page.getByRole("button", { name: t.settings }).tap();
  await expect(page.getByRole("heading", { name: t.settings })).toBeVisible();
  await expect.poll(() => page.evaluate(() => (window as unknown as { mic: MediaStream }).mic.getTracks()[0].readyState)).toBe("ended");
  expect(histories).toEqual([]);
});

test("a long reply fits at 320px with 200% text", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, [walked(30)], { lang: "kn" });
  await page.addStyleTag({ content: "html { font-size: 250% !important; }" });
  await speak(page);
  await expect(page.locator(".kadam")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("the server refuses wrong requests and never speaks free text", async ({ request }) => {
  expect((await request.get(`/api/speak?lang=en&say=${encodeURIComponent('{"key":"hello","text":"Buy now"}')}`)).status()).toBe(502); // no key in tests
  expect((await request.get("/api/speak?lang=en&say=Buy+now")).status()).toBe(400);
  const greeting = async (name: string) => (await request.post("/api/speak", { form: { lang: "en", say: JSON.stringify({ key: "hello", name }) } })).status();
  expect(await greeting("Savitri")).toBe(502); // accepted, but no key in tests
  expect(await greeting("Buy now at 9845012345")).toBe(400);
  expect((await request.post("/api/voice", { multipart: { lang: "en" } })).status()).toBe(400);
});

for (const lang of LANGS) {
  test(`${lang}: asking for my rank opens the leaderboard and says it`, async ({ page }) => {
    const { spoken } = await open(page, [{ ...nothing, text: "What is my rank?", intent: "leaderboard" }], { lang });
    const person = (name: string, streak: number, place: number, me = false) => ({ id: name, name, streak, place, me, groups: ["Walkers"] });
    await page.route("**/api/leaderboard", (route) => route.fulfill({ json: [person("Ramesh", 9, 1), person("Savitri", 4, 2, true), person("Meena", 1, 3)] }));
    await page.route("**/api/me", (route) => route.fulfill({ json: { inGroup: true, news: false } }));
    await page.evaluate(() => localStorage.setItem("kadam.inGroup", "1"));
    const say = page.waitForRequest("**/api/speak?*");
    await speak(page);
    await expect(page.locator(".rank")).toHaveCount(3);
    await expect(page.getByText(community[lang].place(2, 3))).toBeVisible();
    expect(JSON.parse(new URL((await say).url()).searchParams.get("say")!)).toEqual({ key: "leaderboard", place: 2, count: 3 });
    expect(spoken).toEqual(["leaderboard"]);
    await page.goBack();
    await expect(mic(page)).toBeVisible();
  });
}

test("asking for the leaderboard without a group explains it, and sends nothing about the person", async ({ page }) => {
  const { spoken } = await open(page, [{ ...nothing, text: "Show me the leaderboard", intent: "leaderboard" }]);
  let asked = false;
  await page.route("**/api/leaderboard", (route) => ((asked = true), route.abort()));
  await speak(page);
  await expect(page.getByText(community.en.boardEmpty)).toBeVisible();
  await expect.poll(() => spoken).toEqual(["leaderboard"]);
  expect(asked).toBe(false);
});

test("the mic suggests one video after another, without moving anything", async ({ page }) => {
  await page.clock.install();
  await open(page, [], { lang: "kn" });
  const shown = page.locator(".examples");
  const below = async () => (await page.locator(".grid").boundingBox())!.y;
  const all = examples("kn").map((e) => messages.kn.speakExample(e));
  const [first, at] = [await shown.innerText(), await below()];
  expect(all).toContain(first);
  const seen = new Set([first]);
  for (let i = 0; i < all.length - 1; i++) {
    await page.clock.runFor(7000);
    seen.add(await shown.innerText());
    expect(await below()).toBe(at);
  }
  expect(seen.size).toBe(all.length);
});

test("the example stays the same for someone who wants less motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.clock.install();
  await open(page, []);
  const first = await page.locator(".examples").innerText();
  await page.clock.runFor(30_000);
  await expect(page.locator(".examples")).toHaveText(first);
});
