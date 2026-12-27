import { expect, test, type Page } from "@playwright/test";
import { todayInIndia } from "../../lib/streak";
import type { Lang, State } from "../../lib/types";
import { messages } from "../../messages";

/** Opens Kadam with a phone that moves like someone walking two steps a second. */
async function open(page: Page, more: Partial<State> = {}, { lang = "en" as Lang, moves = true } = {}) {
  await page.addInitScript(([state, moves]) => {
    if (!localStorage.getItem("kadam.v2")) localStorage.setItem("kadam.v2", state as string);
    localStorage.setItem("kadam.greeted", new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format());
    if (!moves) return;
    setInterval(() => {
      const y = 9.8 + 3 * Math.sin((Date.now() / 1000) * 2 * Math.PI * 2);
      window.dispatchEvent(new DeviceMotionEvent("devicemotion", { accelerationIncludingGravity: { x: 0, y, z: 0 }, interval: 16 }));
    }, 16);
  }, [JSON.stringify({ lang, name: "Savitri", activities: ["walk", "yoga"], goal: 30, logs: [], ...more }), moves] as const);
  await page.goto("/");
  return messages[lang];
}
const saved = (page: Page): Promise<State> => page.evaluate(() => JSON.parse(localStorage.getItem("kadam.v2")!));
const walk = (page: Page) => page.locator(".activity > button:first-child").first();

for (const lang of ["en", "hi", "kn"] as const) {
  test(`${lang}: a walk counts steps, then shows them with the pace, and Home lists it`, async ({ page }) => {
    const t = await open(page, {}, { lang });
    await page.waitForTimeout(900);
    await walk(page).tap();
    await expect.poll(async () => (await saved(page)).timer?.walk?.steps, { timeout: 15_000 }).toBeGreaterThanOrEqual(12);
    await expect(page.locator(".live-steps")).toBeVisible();
    await expect(page.getByText(t.keepOpen)).toBeVisible();
    await page.getByRole("button", { name: t.finish }).tap();
    await expect(page.getByRole("heading", { name: t.wellDone("Savitri") })).toBeVisible();
    const [log] = (await saved(page)).logs;
    expect(log.steps).toBeGreaterThanOrEqual(12);
    expect(log.pace).toBeGreaterThan(95);
    expect(log.pace).toBeLessThan(130);
    await expect(page.locator(".result")).toContainText(String(log.pace));
    await page.reload(); // the result stays until it is closed
    await page.waitForTimeout(900);
    await page.getByRole("button", { name: t.done }).tap();
    await expect(page.locator(".recent li")).toContainText([t.steps(log.steps!)]);
    await expect(page.locator(".recent li")).toContainText([t.pace(log.pace!)]);
  });
}

test("a double tap on Finish doesn't close the result", async ({ page }) => {
  const t = await open(page, { timer: { activity: "walk", startedAt: Date.now() - 60_000, note: "", walk: { steps: 100, seen: 59_000 } } });
  await page.waitForTimeout(1500);
  const box = (await page.getByRole("button", { name: t.finish }).boundingBox())!;
  for (let i = 0; i < 2; i++) await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(300);
  await expect(page.getByRole("heading", { name: t.wellDone("Savitri") })).toBeVisible();
});

test("steps missed while Kadam was closed are admitted, without a pace", async ({ page }) => {
  const t = await open(page, { timer: { activity: "walk", startedAt: Date.now() - 600_000, note: "", walk: { steps: 300, seen: 200_000 } } });
  await page.waitForTimeout(1500);
  await page.getByRole("button", { name: t.finish }).tap();
  await expect(page.getByText(t.stepsMissing)).toBeVisible();
  await expect(page.getByText(t.paceWord)).toHaveCount(0);
});

test("a phone that can't count saves the minutes and goes straight Home", async ({ page }) => {
  const t = await open(page, { timer: { activity: "walk", startedAt: Date.now() - 600_000, note: "" } }, { moves: false });
  await page.waitForTimeout(1500);
  await expect(page.locator(".live-steps")).toHaveCount(0);
  await page.getByRole("button", { name: t.finish }).tap();
  await expect(page.locator(".recent li")).toHaveCount(1);
  await expect(page.locator(".recent-steps")).toHaveCount(0);
});

test("yoga counts no steps", async ({ page }) => {
  await open(page, { timer: { activity: "yoga", startedAt: Date.now() - 60_000, note: "" } });
  await page.waitForTimeout(1500);
  await expect(page.locator(".live-steps")).toHaveCount(0);
});

test("on an iPhone, the 3, 2, 1 waits for permission, and a no still times the walk", async ({ page }) => {
  await page.addInitScript(() => {
    Object.assign(DeviceMotionEvent, { requestPermission: () => new Promise((yes) => setTimeout(() => yes("denied"), 1500)) });
  });
  await open(page, {}, { moves: false });
  await page.waitForTimeout(900);
  await walk(page).tap();
  await page.waitForTimeout(700);
  await expect(page.locator(".count")).toHaveCount(0);
  await expect(page.locator(".count")).toBeVisible();
  await expect(page.locator(".clock")).toBeVisible({ timeout: 6000 });
});

test("on an iPhone, a walk started by voice offers a button to count steps", async ({ page }) => {
  await page.addInitScript(() => {
    Object.assign(DeviceMotionEvent, {
      requestPermission: () => (navigator.userActivation.isActive ? Promise.resolve("granted") : Promise.reject(new DOMException("", "NotAllowedError"))),
    });
  });
  const t = await open(page, { timer: { activity: "walk", startedAt: Date.now() - 6000, note: "" } }, { moves: false });
  const button = page.getByRole("button", { name: t.countSteps });
  await button.tap();
  await expect(button).toHaveCount(0);
});

test("Home lists the last three activities of any kind", async ({ page }) => {
  const now = Date.now();
  const on = (days: number) => todayInIndia(new Date(now - days * 864e5));
  const t = await open(page, { logs: [
    { at: 1, activity: "cycling", date: on(9), minutes: 5 },
    { at: 2, activity: "yoga", date: on(3), minutes: 15 },
    { at: 3, activity: "walk", date: on(1), minutes: 18, steps: 1836, pace: 102 },
    { at: 4, activity: "badminton", date: on(0), minutes: 40 },
  ] });
  await expect(page.locator(".recent li b:first-child")).toHaveText([t.activity.badminton, t.activity.walk, t.steps(1836), t.activity.yoga]);
  await expect(page.locator(".recent li").nth(1)).toContainText("Yesterday · 18 min");
});

test("the new screens fit 320px with 200% text", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const date = todayInIndia();
  const t = await open(page, { result: 1, logs: [{ at: 1, activity: "walk", date, minutes: 180, steps: 21_345, pace: 119 }] }, { lang: "kn" });
  const fits = async () => {
    await page.addStyleTag({ content: "html { font-size: 250% !important; }" });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  };
  await fits();
  await page.waitForTimeout(900);
  await page.getByRole("button", { name: t.done }).tap();
  await expect(page.locator(".recent li")).toHaveCount(1);
  await fits();
});
