import { writeFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { todayInIndia } from "../../lib/streak";
import { LANGS, type Lang, type Log } from "../../lib/types";
import { messages } from "../../messages";

type Shared = { keys: string[]; type: string; name: string; data: string };

/** Opens Kadam on a phone whose share menu only remembers what it was given. */
async function open(page: Page, { lang = "en" as Lang, result = undefined as number | undefined, pictures = true, fails = "", logs = [] as Log[] }) {
  await page.addInitScript(([state, pictures, fails]) => {
    localStorage.setItem("kadam.v2", state as string);
    localStorage.setItem("kadam.greeted", new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format());
    const shared: unknown[] = ((window as any).shared = []);
    Object.defineProperty(navigator, "canShare", { value: () => pictures, configurable: true });
    Object.defineProperty(navigator, "share", { configurable: true, value: async (what: ShareData) => {
      const file = what.files![0];
      const data = await new Promise((done) => { const r = new FileReader(); r.onload = () => done(r.result); r.readAsDataURL(file); });
      shared.push({ keys: Object.keys(what), type: file.type, name: file.name, data });
      if (fails) throw new DOMException("", fails as string);
    } });
    window.open = ((url: string) => { shared.push(url); return null; }) as typeof window.open;
  }, [JSON.stringify({ lang, name: "Savitri", activities: ["walk", "yoga"], goal: 30, logs, result }), pictures, fails] as const);
  await page.goto("/");
  return messages[lang];
}
const shared = (page: Page) => page.evaluate(() => (window as any).shared as (Shared | string)[]);

const date = todayInIndia();
const three: Log[] = [
  { at: 1, activity: "yoga", date, minutes: 15 },
  { at: 2, activity: "other", date, minutes: 0, note: "Gardening with the grandchildren on roof" },
  { at: 3, activity: "walk", date, minutes: 16, steps: 1165, pace: 73 },
];

for (const lang of LANGS) {
  test(`${lang}: the result and each of the last three activities share a status-sized picture`, async ({ page }, info) => {
    const t = await open(page, { lang, result: 3, logs: three });
    await page.screenshot({ path: info.outputPath("result.png"), fullPage: true });
    await page.getByRole("button", { name: t.share }).tap();
    await expect.poll(async () => (await shared(page)).length).toBe(1);
    await page.getByRole("button", { name: t.done, exact: true }).click({ delay: 900 });
    const icons = page.locator(".recent .share-icon");
    await expect(icons).toHaveCount(3);
    await expect(icons.first()).toHaveAccessibleName(`${t.share}, ${t.activity.walk}`);
    for (let i = 0; i < 3; i++) {
      await icons.nth(i).tap();
      await expect.poll(async () => (await shared(page)).length).toBe(i + 2);
    }
    await page.screenshot({ path: info.outputPath("home.png"), fullPage: true });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

    const pictures = (await shared(page)) as Shared[];
    for (const [i, p] of pictures.entries()) {
      expect(p).toMatchObject({ keys: ["files"], type: "image/png", name: "kadam.png" });
      const png = Buffer.from(p.data.split(",")[1], "base64");
      expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1080, 1920]);
      writeFileSync(info.outputPath(`story-${i}.png`), png);
    }
    expect(pictures[1].data).toBe(pictures[0].data); // the same walk, from the result and from Home
    expect(new Set(pictures.map((p) => p.data)).size).toBe(3);
  });
}

test("a browser that can't share pictures opens WhatsApp with the words", async ({ page }) => {
  await open(page, { pictures: false, result: 3, logs: three });
  await page.getByRole("button", { name: "Share" }).tap();
  const [url] = (await shared(page)) as string[];
  expect(url).toMatch(/^https:\/\/wa\.me\/\?text=/);
  expect(decodeURIComponent(url)).toContain("Walk · 1,165 steps · 16 min");
});

test("closing the share menu stays on the same screen", async ({ page }) => {
  const t = await open(page, { fails: "AbortError", result: 3, logs: three });
  await page.getByRole("button", { name: "Share" }).tap();
  await expect.poll(async () => (await shared(page)).length).toBe(1);
  await expect(page.getByRole("heading", { name: t.wellDone("Savitri") })).toBeVisible();
});
