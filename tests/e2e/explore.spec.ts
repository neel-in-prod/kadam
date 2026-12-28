import { expect, test, type Page } from "@playwright/test";
import { GUIDES } from "../../lib/guides";
import { LANGS, type Lang } from "../../lib/types";
import { messages } from "../../messages";

async function openGuide(page: Page, lang: Lang, name: string, kind: "yoga" | "exercise" = "yoga") {
  const t = messages[lang];
  await page.addInitScript((state) => {
    if (!localStorage.getItem("kadam.v2")) localStorage.setItem("kadam.v2", JSON.stringify(state));
  }, { lang, name: "Savitri", activities: ["walk"], goal: 10, logs: [] });
  await page.goto("/");
  await settle(page);
  await page.getByRole("button", { name: t.explore }).tap();
  await expect(page.getByRole("heading", { name: t.explore })).toBeVisible();
  if (kind === "exercise") await page.getByRole("button", { name: t.activity.exercise, exact: true }).tap();
  await page.getByRole("button", { name }).tap();
  await expect(page.getByRole("heading", { name })).toBeVisible();
  return t;
}

/** Waits out the double-tap guard. */
const settle = (page: Page) => page.waitForTimeout(900);

const seconds = (page: Page) => page.locator("video").evaluate((v: HTMLVideoElement) => v.currentTime);

for (const [lang, name] of [["en", "Child Pose"], ["hi", "बालासन"], ["kn", "ಬಾಲಾಸನ"], ["mr", "बालासन"], ["gu", "બાલાસન"]] as const) {
  test(`${lang}: a guided video plays, pauses and adds its minutes`, async ({ page }) => {
    const t = await openGuide(page, lang, name);
    await expect(page.locator("video")).toHaveAttribute("src", `/guides/child-pose/${lang}.mp4`);
    expect(await seconds(page)).toBe(0); // nothing plays before Start

    await page.getByRole("button", { name: t.start, exact: true }).tap();
    await expect.poll(() => seconds(page)).toBeGreaterThan(1);
    await settle(page);
    await page.getByRole("button", { name: t.pause }).tap();
    const at = await seconds(page);
    await page.waitForTimeout(1000);
    expect(await seconds(page)).toBeCloseTo(at, 0);
    await page.getByRole("button", { name: t.resume }).tap();
    await expect.poll(() => seconds(page)).toBeGreaterThan(at + 0.5);

    await settle(page);
    await page.getByRole("button", { name: t.finish }).tap();
    await expect(page.getByText(t.ring(1, 10))).toBeAttached();
    await settle(page);
    await page.getByRole("button", { name: t.save, exact: true }).tap();
    await settle(page);
    await page.getByRole("button", { name: t.today, exact: true }).tap();
    await expect(page.getByText(t.noStreak)).toBeVisible(); // 1 of 10 minutes
    await expect(page.locator(".activity.done", { hasText: t.activity.yoga })).toContainText(t.minutes(1));
  });
}

test("a video that reaches its end adds its minutes once", async ({ page }) => {
  const t = await openGuide(page, "en", "Child Pose");
  await page.getByRole("button", { name: t.start, exact: true }).tap();
  await expect.poll(() => seconds(page)).toBeGreaterThan(0);
  await page.locator("video").evaluate((v: HTMLVideoElement) => (v.currentTime = v.duration - 1));
  await expect(page.getByText(t.ring(1, 10))).toBeAttached();
  const logs = await page.evaluate(() => JSON.parse(localStorage.getItem("kadam.v2")!).logs);
  expect(logs).toHaveLength(1);
});

test("Back leaves a video before and during it, and adds nothing", async ({ page }) => {
  const t = await openGuide(page, "en", "Child Pose");
  const back = page.getByRole("button", { name: t.back, exact: true });
  await back.tap();
  await expect(page.getByRole("heading", { name: t.explore })).toBeVisible();
  await page.getByRole("button", { name: "Child Pose" }).tap();
  await page.getByRole("button", { name: t.start, exact: true }).tap();
  await expect.poll(() => seconds(page)).toBeGreaterThan(0);
  await back.dblclick();
  await expect(page.getByRole("heading", { name: t.explore })).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("kadam.v2")!).logs)).toHaveLength(0);
});

test("the switch shows yoga or exercise, and Back returns to the card that was opened", async ({ page }) => {
  const t = await openGuide(page, "en", "Sun Salutation");
  await page.getByRole("button", { name: t.back, exact: true }).tap();
  await expect(page.getByRole("button", { name: "Sun Salutation" })).toBeInViewport();
  await expect(page.getByRole("button", { name: "Sun Salutation" })).toBeFocused();
  await expect(page.locator(".guide-card")).toHaveCount(15);
  await page.getByRole("button", { name: t.activity.exercise, exact: true }).tap();
  await expect(page.locator(".guide-card")).toHaveCount(6);
  await settle(page);
  await page.getByRole("button", { name: "Leg Lifts" }).tap();
  await expect(page.getByRole("heading", { name: "Leg Lifts" })).toBeVisible();
  await settle(page);
  await page.getByRole("button", { name: t.back, exact: true }).tap();
  await expect(page.getByRole("button", { name: "Leg Lifts" })).toBeFocused();
});

test("finishing an exercise video adds it as Exercise", async ({ page }) => {
  const t = await openGuide(page, "en", "Chair Squats", "exercise");
  await page.getByRole("button", { name: t.start, exact: true }).tap();
  await expect.poll(() => seconds(page)).toBeGreaterThan(0);
  await settle(page);
  await page.getByRole("button", { name: t.finish }).tap();
  await expect(page.getByText(`${t.activity.exercise}, ${t.minutes(1)}`)).toBeVisible();
  const logs = await page.evaluate(() => JSON.parse(localStorage.getItem("kadam.v2")!).logs);
  expect(logs).toMatchObject([{ activity: "exercise", minutes: 1 }]);
});

test("every video in every language plays with sound", async ({ page }) => {
  await page.goto("/");
  const bad = await page.evaluate(async ([ids, langs]) => {
    const check = (src: string) =>
      new Promise<string>((done) => {
        const v = document.createElement("video");
        v.preload = "auto";
        v.muted = true;
        v.onerror = () => done(`${src} failed`);
        v.ontimeupdate = () => {
          const sound = (v as unknown as { webkitAudioDecodedByteCount: number }).webkitAudioDecodedByteCount;
          if (v.currentTime < 0.3) return;
          v.ontimeupdate = null;
          v.pause();
          v.removeAttribute("src");
          done(sound > 0 && v.videoWidth === 720 ? "" : `${src} has no sound or picture`);
        };
        v.src = src;
        void v.play();
      });
    const found: string[] = [];
    for (const id of ids) found.push(...(await Promise.all(langs.map((l) => check(`/guides/${id}/${l}.mp4`)))));
    return found.filter(Boolean);
  }, [GUIDES.map((g) => g.id), LANGS] as const);
  expect(bad).toEqual([]);
});
