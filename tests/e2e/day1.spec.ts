import { expect, test, type Page } from "@playwright/test";
import type { Lang } from "../../lib/types";
import { messages, type Messages } from "../../messages";

const FRIDAY = new Date("2026-12-25T06:00:00Z");
const MONDAY = new Date("2026-12-28T06:00:00Z");

async function setUp(page: Page, lang: Lang = "en") {
  const t = messages[lang];
  await page.goto("/");
  await page.locator("#language").selectOption(lang);
  await page.getByLabel(t.nameTitle).fill("Savitri");
  await page.getByRole("button", { name: t.activity.walk }).tap();
  await page.getByRole("button", { name: t.activity.yoga }).tap();
  await page.getByRole("button", { name: t.start }).tap();
  await expect(page.getByRole("heading", { name: t.greeting("Savitri") })).toBeVisible();
  return t;
}

/** Taps an activity, then a number of minutes. */
async function add(page: Page, t: Messages, name: string, minutes: number) {
  await activity(page, name).tap();
  await page.getByRole("dialog").getByRole("button", { name: t.minutes(minutes), exact: true }).tap();
  await expect(page.getByRole("dialog")).toBeHidden();
}

const activity = (page: Page, name: string) => page.locator(".activity > button:first-child", { hasText: name });

for (const lang of ["en", "hi", "kn"] as const) {
  test(`${lang}: set up, log, reload and undo`, async ({ page }) => {
    const t = await setUp(page, lang);
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    await expect(page.getByText(t.noStreak)).toBeVisible();
    await add(page, t, t.activity.walk, 5);
    await expect(page.getByText(t.streak(1))).toBeVisible();
    await expect(page.getByText(t.ring(5))).toBeVisible();
    await page.reload();
    await expect(page.getByText(t.streak(1))).toBeVisible();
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
  await expect(page.getByText(t.streak(1))).toBeVisible();
  await page.waitForTimeout(900); // past the double-tap guard
  await page.getByRole("button", { name: `${t.undo}, ${t.activity.walk}` }).tap();
  await expect(activity(page, t.activity.walk)).toContainText(t.minutes(5));
  await expect(page.getByText(t.ringDone(25))).toBeVisible();
});

test("double taps add once and undo once", async ({ page }) => {
  const t = await setUp(page);
  const twice = async (name: string) => {
    const box = (await page.getByRole("button", { name, exact: true }).boundingBox())!;
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    await page.touchscreen.tap(x, y);
    await page.touchscreen.tap(x, y);
  };
  await activity(page, t.activity.walk).tap();
  await twice(t.minutes(5));
  await expect(page.getByText(t.ring(5))).toBeVisible();
  await page.keyboard.press("Escape"); // in case the second tap opened another activity
  await add(page, t, t.activity.walk, 20);
  await page.waitForTimeout(900);
  await twice(`${t.undo}, ${t.activity.walk}`);
  await expect(page.getByText(t.ring(5))).toBeVisible();
});

test("cancelling the minutes adds nothing", async ({ page }) => {
  const t = await setUp(page);
  await activity(page, t.activity.walk).tap();
  await page.getByRole("button", { name: t.cancel }).tap();
  await expect(page.getByText(t.noStreak)).toBeVisible();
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

test("yesterday can be added, and says when it belongs to last week", async ({ page }) => {
  await page.clock.setFixedTime(FRIDAY);
  const t = await setUp(page);
  await page.getByRole("button", { name: t.forgot }).tap();
  await add(page, t, t.activity.yoga, 10);
  await expect(page.getByText(t.lastWeek)).toBeHidden();
  await page.getByRole("button", { name: t.save }).tap();
  await expect(page.getByText(t.streak(1))).toBeVisible();

  await page.clock.setFixedTime(MONDAY);
  await page.reload();
  await page.getByRole("button", { name: t.forgot }).tap();
  await add(page, t, t.activity.yoga, 10);
  await expect(page.getByText(t.lastWeek)).toBeVisible();
});

test("settings save at once", async ({ page }) => {
  await setUp(page);
  await page.getByRole("button", { name: messages.en.settings }).tap();
  await page.getByRole("button", { name: "ಕನ್ನಡ" }).tap();
  const t = messages.kn;
  await page.getByLabel(t.name).fill("Meena");
  await page.getByRole("button", { name: t.activity.cycling }).tap();
  await page.goBack();
  await expect(page.getByRole("heading", { name: t.greeting("Meena") })).toBeVisible();
  await expect(activity(page, t.activity.cycling)).toBeVisible();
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
  await page.waitForTimeout(900); // past the double-tap guard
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
  await activity(page, t.activity.other).tap();
  await page.getByLabel(t.otherNote).fill("Farm work");
  await page.getByRole("button", { name: t.minutes(30) }).tap();
  await expect(activity(page, "Farm work")).toContainText(t.minutes(35));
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
  const sheet = page.getByRole("dialog");
  expect(await sheet.evaluate((d) => d.scrollWidth - d.clientWidth)).toBe(0);
  await page.getByRole("button", { name: t.cancel }).tap(); // reachable by scrolling
});

test("the main layout is applied: side margins, wide buttons, two columns", async ({ page }) => {
  await page.goto("/");
  const box = async (name: string) => (await page.getByRole("button", { name }).boundingBox())!;
  const [start, walk, yoga] = await Promise.all(["Start", "Walk", "Yoga"].map(box));
  expect(start.x).toBe(16);
  expect(start.width).toBe(328);
  expect(yoga.y).toBe(walk.y);
});
