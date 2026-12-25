import { expect, test, type Page } from "@playwright/test";
import { messages } from "../../messages";

async function setUp(page: Page, lang: "hi" | "kn") {
  const t = messages[lang];
  await page.goto("/");
  await page.getByRole("button", { name: lang === "hi" ? "हिन्दी" : "ಕನ್ನಡ" }).tap();
  await page.getByRole("button", { name: t.next }).tap();
  await expect(page.getByText(t.nameError)).toBeVisible();
  await page.getByLabel(t.nameTitle).fill("Savitri");
  await page.getByRole("button", { name: t.next }).tap();
  await page.getByRole("button", { name: t.next }).tap();
  await expect(page.getByText(t.activitiesError)).toBeVisible();
  await page.getByRole("button", { name: t.activity.walk }).tap();
  await page.getByRole("button", { name: t.activity.yoga }).tap();
  await page.getByRole("button", { name: t.next }).tap();
  await page.getByRole("button", { name: t.start }).tap();
  await expect(page.getByText(t.adultError)).toBeVisible();
  await page.getByLabel(t.adult).check();
  await page.getByRole("button", { name: t.start }).tap();
  await expect(page.getByRole("heading", { name: t.greeting("Savitri") })).toBeVisible();
  return t;
}

for (const lang of ["hi", "kn"] as const) {
  test(`${lang}: set up, log, reload and undo`, async ({ page }) => {
    const t = await setUp(page, lang);
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    await expect(page.getByText(t.progress(0, 4))).toBeVisible();

    await page.getByRole("button", { name: t.activity.walk }).tap();
    await expect(page.getByText(t.progress(1, 4))).toBeVisible();

    await page.reload();
    await expect(page.getByText(t.progress(1, 4))).toBeVisible();
    await page.getByRole("button", { name: t.undo }).tap();
    await expect(page.getByText(t.progress(0, 4))).toBeVisible();
  });
}

test("a double tap logs once and does not undo", async ({ page }) => {
  const t = await setUp(page, "hi");
  await page.getByRole("button", { name: t.activity.walk }).dblclick();
  await page.waitForTimeout(300);
  await expect(page.getByText(t.progress(1, 4))).toBeVisible();
});

test("yesterday can be added", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-25T06:00:00Z"));
  const t = await setUp(page, "hi");
  await page.getByRole("button", { name: t.forgot }).tap();
  await page.getByRole("button", { name: t.activity.yoga }).tap();
  await page.getByRole("button", { name: t.save }).tap();
  await expect(page.getByText(t.progress(1, 4))).toBeVisible();
  await expect(page.getByRole("button", { name: t.activity.yoga, exact: true })).toBeVisible();
});

test("settings change language and activities, and the new goal waits for Monday", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-25T06:00:00Z"));
  await setUp(page, "hi");
  await page.getByRole("button", { name: messages.hi.settings }).tap();
  await page.getByRole("button", { name: "ಕನ್ನಡ" }).tap();
  const t = messages.kn;
  await page.getByRole("button", { name: t.activity.cycling }).tap();
  await page.getByRole("button", { name: t.more }).tap();
  await page.getByRole("button", { name: t.save }).tap();
  await expect(page.getByRole("button", { name: t.activity.cycling })).toBeVisible();
  await expect(page.getByText(t.progress(0, 4))).toBeVisible();
  await page.clock.setFixedTime(new Date("2026-12-28T06:00:00Z"));
  await page.reload();
  await expect(page.getByText(t.progress(0, 5))).toBeVisible();
});

test("nothing overflows at 320px with 200% text", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await setUp(page, "kn");
  await page.addStyleTag({ content: "html { font-size: 250% !important; }" });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
