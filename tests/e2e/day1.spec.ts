import { expect, test, type Locator, type Page } from "@playwright/test";
import { LANGS, type Lang } from "../../lib/types";
import { messages, type Messages } from "../../messages";

const FRIDAY = new Date("2026-12-25T06:00:00Z");
const MONDAY = new Date("2026-12-28T06:00:00Z");
const COUNTDOWN_MS = 4000;

async function setUp(page: Page, lang: Lang = "en", time = FRIDAY, goal = 10) {
  const t = messages[lang];
  await page.clock.install({ time });
  await page.goto("/");
  await page.locator("#language").selectOption(lang);
  await page.getByLabel(t.nameTitle).fill("Savitri");
  await page.getByRole("button", { name: t.activity.walk }).tap();
  await page.getByRole("button", { name: t.activity.yoga }).tap();
  await page.getByRole("button", { name: t.minutes(goal), exact: true }).tap();
  await page.getByRole("button", { name: t.start }).tap();
  await expect(page.getByRole("heading", { name: t.greeting("Savitri") })).toBeVisible();
  await settle(page);
  return t;
}

/** Times an activity by moving the page's clock forward. */
async function add(page: Page, t: Messages, name: string, minutes: number) {
  await settle(page);
  await start(page, name);
  await page.clock.fastForward(minutes * 60_000);
  await page.getByRole("button", { name: t.finish }).tap();
  await expect(page.getByRole("timer")).toBeHidden();
  await settle(page);
}

/** Taps a card and waits out 3, 2, 1, Go. */
async function start(page: Page, name: string) {
  await activity(page, name).tap();
  await expect(page.locator(".count")).toBeVisible();
  await page.clock.fastForward(COUNTDOWN_MS);
  await expect(page.locator(".clock")).toBeVisible();
}

/** Moves past the double-tap guard. */
const settle = (page: Page) => page.clock.fastForward(1000);

const activity = (page: Page, name: string) => page.locator(".activity > button:first-child", { hasText: name });

for (const lang of LANGS) {
  test(`${lang}: set up, log, reload and undo`, async ({ page }) => {
    const t = await setUp(page, lang);
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    await expect(page.getByText(t.noStreak)).toBeVisible();
    await add(page, t, t.activity.walk, 5);
    await expect(page.getByText(t.ring(5, 10))).toBeVisible();
    await expect(page.getByText(t.noStreak)).toBeVisible(); // half a ring doesn't count
    await expect(page.getByText(t.streakRule(0))).toBeVisible();
    await add(page, t, t.activity.walk, 5);
    await expect(page.getByText(t.ringDone(10))).toBeVisible();
    await expect(page.getByText(`1 ${t.streak}`)).toBeVisible();
    await expect(page.getByText(t.streakRule(1))).toBeVisible();
    await page.reload();
    await expect(page.getByText(`1 ${t.streak}`)).toBeVisible();
    await settle(page);
    await page.getByRole("button", { name: t.undo }).tap();
    await expect(page.getByText(t.noStreak)).toBeVisible();
    await expect(activity(page, t.activity.walk)).toBeFocused();
  });
}

test("setup opens in English, explains what is missing and survives a reload", async ({ page }) => {
  const { en, hi } = messages;
  await page.goto("/");
  await expect(page.getByText(en.nameTitle)).toBeVisible();
  await expect(page.getByText(en.safety)).toBeVisible();
  await expect(page.getByText(en.adult)).toBeVisible();
  await page.getByRole("button", { name: en.start }).tap();
  await expect(page.getByText(en.nameError)).toBeVisible();
  await expect(page.getByText(en.activitiesError)).toBeVisible();
  await expect(page.getByText(en.goalError, { exact: true })).toBeVisible();
  await expect(page.getByLabel(en.nameTitle)).toBeFocused();

  await page.locator("#language").selectOption("hi");
  await page.getByLabel(hi.nameTitle).fill("Savitri");
  await page.getByRole("button", { name: hi.activity.yoga }).tap();
  await page.reload();
  await expect(page.getByLabel(hi.nameTitle)).toHaveValue("Savitri");
  await expect(page.getByRole("button", { name: hi.activity.yoga })).toHaveAttribute("aria-pressed", "true");
});

test("short activities add up to complete the ring, and Undo removes the latest", async ({ page }) => {
  const t = await setUp(page);
  await add(page, t, t.activity.walk, 5);
  await add(page, t, t.activity.walk, 5);
  await add(page, t, t.activity.yoga, 20);
  await expect(page.getByText(t.ringDone(30))).toBeVisible();
  await expect(activity(page, t.activity.walk)).toContainText(t.minutes(10));
  await expect(page.getByText(`1 ${t.streak}`)).toBeVisible();
  await page.getByRole("button", { name: `${t.undo}, ${t.activity.walk}` }).tap();
  await expect(activity(page, t.activity.walk)).toContainText(t.minutes(5));
  await expect(page.getByText(t.ringDone(25))).toBeVisible();
});

test("the timer counts up, fills the ring and survives a reload", async ({ page }) => {
  const t = await setUp(page);
  await start(page, t.activity.walk);
  await page.clock.fastForward(125_000);
  await expect(page.getByRole("timer")).toHaveText(/^2:0\d$/);
  await expect(page.getByText(t.ring(2, 10))).toBeVisible();
  await page.reload();
  await expect(page.getByRole("timer")).toHaveText(/^2:\d\d$/);
  await page.clock.fastForward(8 * 60_000);
  await expect(page.getByText(t.ringDone(10))).toBeVisible();
  await page.getByRole("button", { name: t.finish }).tap();
  await expect(activity(page, t.activity.walk)).toContainText(t.minutes(10));
  await expect(page.getByText(`1 ${t.streak}`)).toBeVisible();
});

for (const lang of LANGS) {
  test(`${lang}: a card counts 3, 2, 1, Go before the timer starts at zero`, async ({ page }) => {
    const t = await setUp(page, lang);
    const now = await page.evaluate(() => Date.now());
    await page.clock.pauseAt(now + 5000);
    await expect(activity(page, t.activity.walk).locator(".play")).toBeVisible();
    await activity(page, t.activity.walk).tap();
    for (const text of ["3", "2", "1", t.go]) {
      await expect(page.locator(".count")).toHaveText(text);
      await expect(page.getByRole("button", { name: t.finish })).toHaveCount(0);
      await page.clock.runFor(1000);
    }
    await expect(page.locator(".clock")).toHaveText("0:00");
    await page.clock.runFor(1000);
    await expect(page.locator(".clock")).toHaveText("0:01");
  });
}

test("the countdown survives a reload, and Back leaves it without adding anything", async ({ page }) => {
  const t = await setUp(page);
  await activity(page, t.activity.walk).tap();
  await expect(page.locator(".count")).toBeVisible();
  await page.reload();
  await expect(page.locator(".count")).toBeVisible();
  await settle(page);
  await page.getByRole("button", { name: t.back, exact: true }).tap();
  await expect(page.getByRole("heading", { name: t.greeting("Savitri") })).toBeVisible();
  await expect(page.getByText(t.noStreak)).toBeVisible();
  await page.clock.fastForward(60_000);
  await expect(page.getByRole("timer")).toHaveCount(0);
});

test("Pause stops the clock, also after a reload, and pauses add no minutes", async ({ page }) => {
  const t = await setUp(page);
  await start(page, t.activity.walk);
  await page.clock.fastForward(180_000);
  await page.getByRole("button", { name: t.pause }).tap();
  await page.clock.fastForward(3600_000);
  await expect(page.getByRole("timer")).toHaveText(/^3:0\d$/);
  await page.reload();
  await page.clock.fastForward(60_000);
  await expect(page.getByRole("timer")).toHaveText(/^3:0\d$/);
  await page.getByRole("button", { name: t.resume }).tap();
  await page.clock.fastForward(120_000);
  await expect(page.getByRole("timer")).toHaveText(/^5:0\d$/);
  await page.getByRole("button", { name: t.finish }).tap();
  await expect(page.getByText(t.ring(5, 10))).toBeVisible();
});

test("a wrong tap is removed with Finish and Undo", async ({ page }) => {
  const t = await setUp(page);
  await start(page, t.activity.walk);
  await settle(page);
  await page.getByRole("button", { name: t.finish }).tap();
  await settle(page);
  await page.getByRole("button", { name: `${t.undo}, ${t.activity.walk}` }).tap();
  await expect(page.getByText(t.noStreak)).toBeVisible();
});

test("double taps start, finish and undo only once", async ({ page }) => {
  const t = await setUp(page);
  const twice = async (button: Locator) => {
    await button.scrollIntoViewIfNeeded();
    const box = (await button.boundingBox())!;
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    await page.touchscreen.tap(x, y);
    await page.touchscreen.tap(x, y);
  };
  await twice(activity(page, t.activity.walk));
  await expect(page.locator(".count")).toBeVisible();
  await page.clock.fastForward(COUNTDOWN_MS);
  await expect(page.locator(".clock")).toBeVisible();
  await page.clock.fastForward(5 * 60_000);
  await twice(page.getByRole("button", { name: t.finish }));
  await expect(page.getByText(t.ring(5, 10))).toBeVisible();
  await expect(page.getByRole("timer")).toBeHidden();
  await add(page, t, t.activity.walk, 20);
  await twice(page.getByRole("button", { name: `${t.undo}, ${t.activity.walk}` }));
  await expect(page.getByText(t.ring(5, 10))).toBeVisible();
});

test("the phone's Back button returns to Home", async ({ page }) => {
  const t = await setUp(page);
  for (const [button, title] of [[t.settings, t.settings], [t.forgot, t.yesterdayTitle]]) {
    await page.getByRole("button", { name: button }).tap();
    await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
    await page.goBack();
    await expect(page.getByRole("heading", { name: t.greeting("Savitri") })).toBeVisible();
  }
});

/** Adds something for yesterday, on its page. */
async function addYesterday(page: Page, t: Messages, name: string, minutes: number) {
  await settle(page);
  await activity(page, name).tap();
  await settle(page);
  await page.getByRole("button", { name: t.minutes(minutes), exact: true }).tap();
}

test("yesterday asks how many minutes, and counts once its ring is complete", async ({ page }) => {
  const t = await setUp(page);
  await page.getByRole("button", { name: t.forgot }).tap();
  await settle(page);
  await activity(page, t.activity.yoga).tap();
  await expect(page.getByRole("heading", { name: `${t.activity.yoga}: ${t.howMany}` })).toBeFocused();
  await settle(page);
  await page.getByRole("button", { name: t.back }).tap();
  await addYesterday(page, t, t.activity.yoga, 15);
  await expect(activity(page, t.activity.yoga)).toContainText(t.minutes(15));
  await expect(page.getByText(t.lastWeek)).toBeHidden();
  await page.getByRole("button", { name: t.save }).tap();
  await expect(page.getByText(`1 ${t.streak}`)).toBeVisible();
  await expect(page.getByText(t.ring(0, 10))).toBeVisible();
});

test("adding Sunday on Monday says it belongs to last week", async ({ page }) => {
  const t = await setUp(page, "en", MONDAY);
  await page.getByRole("button", { name: t.forgot }).tap();
  await addYesterday(page, t, t.activity.yoga, 10);
  await expect(page.getByText(t.lastWeek)).toBeVisible();
});

test("a goal above 60 minutes can be typed or stepped, and changes only today's ring", async ({ page }) => {
  const t = await setUp(page);
  await page.getByRole("button", { name: t.forgot }).tap();
  await addYesterday(page, t, t.activity.yoga, 10);
  await page.getByRole("button", { name: t.save }).tap();
  await add(page, t, t.activity.walk, 10);
  await expect(page.getByText(`2 ${t.streak}`)).toBeVisible();

  await page.getByRole("button", { name: t.settings }).tap();
  const minutes = page.getByRole("textbox", { name: t.goalTitle });
  await expect(minutes).toHaveCount(0);
  await page.getByRole("button", { name: t.goalMore }).tap();
  await expect(minutes).toHaveValue("90");
  await page.getByRole("button", { name: t.minutes(95) }).tap();
  await expect(minutes).toHaveValue("95");
  await minutes.fill("999");
  await minutes.blur();
  await expect(minutes).toHaveValue("300");
  await minutes.fill("20");
  await minutes.blur();
  await expect(minutes).toHaveValue("61");
  await minutes.fill("120");
  await page.getByRole("button", { name: t.save }).tap();
  await expect(page.getByText(t.ring(10, 120))).toBeVisible();
  await expect(page.getByText(`1 ${t.streak}`)).toBeVisible(); // yesterday keeps the goal it had
});

test("the longest goal fits 320px with 200% text, in the ring and in Settings", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const t = await setUp(page, "kn");
  await add(page, t, t.activity.walk, 5);
  await page.getByRole("button", { name: t.settings }).tap();
  await page.getByRole("button", { name: t.goalMore }).tap();
  await page.getByRole("textbox", { name: t.goalTitle }).fill("300");
  await page.addStyleTag({ content: "html { font-size: 250% !important; }" });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByRole("button", { name: t.save }).tap();
  const [ring, text] = await page.locator(".ring").evaluate((r) => [r, r.querySelector("text")!].map((e) => e.getBoundingClientRect().width));
  expect(text).toBeLessThan(ring * 0.75); // inside the line, which is 11% thick on each side
});

test("settings save at once", async ({ page }) => {
  const t = await setUp(page, "kn");
  await page.getByRole("button", { name: t.settings }).tap();
  await expect(page.getByRole("heading", { name: t.settings })).toBeVisible();
  await page.getByLabel(t.name).fill("Meena");
  await page.getByRole("button", { name: t.activity.cycling }).tap();
  await page.goBack();
  await expect(page.getByRole("heading", { name: t.greeting("Meena") })).toBeVisible();
  await expect(activity(page, t.activity.cycling)).toBeVisible();
});

test("the language can be changed later, and entries are kept", async ({ page }) => {
  const t = await setUp(page, "kn");
  await add(page, t, t.activity.walk, 5);
  await page.getByRole("button", { name: t.settings }).tap();
  await page.getByLabel("Language").selectOption("hi");
  const { hi } = messages;
  await expect(page.getByRole("heading", { name: hi.settings })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await page.getByRole("button", { name: hi.save }).tap();
  await expect(page.getByRole("heading", { name: hi.greeting("Savitri") })).toBeVisible();
  await expect(page.getByText(hi.ring(5, 10))).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: hi.greeting("Savitri") })).toBeVisible();
});

test("the ring fills to the goal chosen at setup, which can be changed", async ({ page }) => {
  const t = await setUp(page, "en", FRIDAY, 30);
  await add(page, t, t.activity.walk, 15);
  await expect(page.getByText(t.ring(15, 30))).toBeVisible();
  await expect(page.locator(".ring text")).toHaveText("15/30");
  await page.getByRole("button", { name: t.settings }).tap();
  await expect(page.getByRole("button", { name: t.minutes(30), exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: t.minutes(15), exact: true }).tap();
  await page.goBack();
  await expect(page.getByText(t.ringDone(15))).toBeVisible();
});

test("someone who set up before goals existed gets ten minutes", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("kadam.v2", JSON.stringify({ lang: "en", name: "S", activities: ["walk"], logs: [] })));
  await page.reload();
  await expect(page.getByText(messages.en.ring(0, 10))).toBeVisible();
});

test("the streak and the ring sit side by side", async ({ page }) => {
  await setUp(page);
  const [streak, ring] = await Promise.all([0, 1].map(async (i) => (await page.locator(".summary .stat").nth(i).boundingBox())!));
  expect(ring.y).toBe(streak.y);
  expect(ring.x).toBeGreaterThan(streak.x + streak.width);
});

test("the last activity can't be removed, and a removed one can still be undone today", async ({ page }) => {
  const t = await setUp(page);
  await add(page, t, t.activity.walk, 5);
  await page.getByRole("button", { name: t.settings }).tap();
  await page.getByRole("button", { name: t.activity.walk }).tap();
  await page.getByRole("button", { name: t.activity.yoga }).tap();
  await expect(page.getByText(t.activitiesError)).toBeVisible();
  await page.getByRole("button", { name: t.save }).tap();
  await expect(activity(page, t.activity.yoga)).toBeVisible();
  await settle(page);
  await page.getByRole("button", { name: t.undo }).tap();
  await expect(activity(page, t.activity.walk)).toHaveCount(0);
  await expect(page.getByText(t.noStreak)).toBeVisible();
});

test("something else can be named, or left blank", async ({ page }) => {
  const t = await setUp(page);
  await page.getByRole("button", { name: t.settings }).tap();
  await page.getByRole("button", { name: t.activity.other }).tap();
  await page.getByRole("button", { name: t.save }).tap();
  await add(page, t, t.activity.other, 5);
  await expect(activity(page, t.activity.other)).toContainText(t.minutes(5));
  await start(page, t.activity.other);
  await page.getByLabel(t.otherNote).fill("Farm work");
  await page.clock.fastForward(30 * 60_000);
  await page.getByRole("button", { name: t.finish }).tap();
  await expect(activity(page, "Farm work")).toContainText(t.minutes(35));
});

test("Home warns when the streak is at risk, then shows the best streak after a break", async ({ page }) => {
  const saved = (dates: number[]) =>
    JSON.stringify({
      lang: "hi",
      name: "Savitri",
      activities: ["walk"],
      logs: dates.map((d) => ({ at: d, activity: "walk", date: `2026-12-${d}`, minutes: 10 })),
    });
  const t = messages.hi;
  await page.clock.install({ time: new Date("2026-12-27T06:00:00Z") }); // Sunday
  await page.goto("/");
  await page.evaluate((s) => localStorage.setItem("kadam.v2", s), saved([14, 15, 16, 17, 21, 22, 23]));
  await page.reload();
  await expect(page.getByText(`7 ${t.streak}`)).toBeVisible();
  await expect(page.getByText(t.streakNeeds(1))).toBeVisible();
  await expect(page.getByText(t.best(7))).toHaveCount(0);
  await page.clock.fastForward(24 * 3600_000);
  await page.reload();
  await expect(page.getByText(t.noStreak)).toBeVisible();
  await expect(page.getByText(t.best(7))).toBeVisible();
});

test("nothing overflows at 320px with 200% text", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const big = () => page.addStyleTag({ content: "html { font-size: 250% !important; }" });
  const width = () => page.evaluate(() => document.documentElement.scrollWidth);
  await page.goto("/");
  await big();
  expect(await width()).toBeLessThanOrEqual(320);
  const t = await setUp(page, "kn");
  await add(page, t, t.activity.walk, 5);
  await big();
  expect(await width()).toBeLessThanOrEqual(320);
  await activity(page, t.activity.walk).tap();
  await expect(page.locator(".count")).toBeVisible();
  expect(await width()).toBeLessThanOrEqual(320);
  await page.clock.fastForward(3500);
  await expect(page.locator(".count")).toHaveText(t.go);
  expect(await width()).toBeLessThanOrEqual(320);
  await page.clock.fastForward(1000);
  await expect(page.locator(".clock")).toBeVisible();
  expect(await width()).toBeLessThanOrEqual(320);
});

test("the main layout is applied: side margins, wide buttons, two columns", async ({ page }) => {
  await page.goto("/");
  const box = async (name: string) => (await page.getByRole("button", { name }).boundingBox())!;
  const [start, walk, yoga] = await Promise.all(["Start", "Walk", "Yoga"].map(box));
  expect(start.x).toBe(16);
  expect(start.width).toBe(328);
  expect(yoga.y).toBe(walk.y);
});
