import { expect, test, type Browser, type Page } from "@playwright/test";
import { todayInIndia } from "../../lib/streak";
import type { Lang } from "../../lib/types";
import { community } from "../../messages/community";

// Each test uses its own part of India, because they share a database.
const PLACE = { area: "Hazratganj, Lucknow", detail: "Uttar Pradesh", lat: 26.85, lon: 80.94 };

async function phone(browser: Browser, lang: Lang = "en", at?: { latitude: number; longitude: number }, place = PLACE) {
  const context = await browser.newContext({ ...(at && { geolocation: at, permissions: ["geolocation"] }) });
  const page = await context.newPage();
  const asked: unknown[] = [];
  await page.route("**/api/places", (route) => {
    asked.push(route.request().postDataJSON());
    return route.fulfill({ json: [place] });
  });
  await page.addInitScript((lang) => {
    localStorage.setItem("kadam.v2", JSON.stringify({ lang, name: "Savitri", activities: ["walk"], goal: 20, logs: [] }));
  }, lang);
  await openCommunity(page);
  return { page, asked };
}

async function openCommunity(page: Page) {
  await page.goto("/");
  await page.waitForTimeout(900);
  await page.locator(".tabs button").nth(1).tap();
}

async function addGroup(browser: Browser, name: string, lat: number, lon: number, open = true) {
  const { request } = await browser.newContext({ baseURL: "http://localhost:3210" });
  const profile = { name: "Admin", lang: "en", goal: 20, minutes: 0, date: todayInIndia(), streak: 0, streakEnds: todayInIndia() };
  const made = await request.post("/api/groups", { data: { name, activity: "walk", area: "Park", lat, lon, max: 9, public: open, profile } });
  expect(made.status()).toBe(200);
}

for (const [lang, latitude] of [["en", 15.1], ["hi", 16.1], ["kn", 17.1], ["mr", 18.1], ["gu", 19.1]] as const) {
  test(`${lang}: sharing my location shows public groups within 20 km, nearest first`, async ({ browser }) => {
    const w = community[lang];
    const lon = 76.5;
    await addGroup(browser, "Eighteen", latitude + 0.162, lon); // 18.0 km
    await addGroup(browser, "Three", latitude, lon + 0.028); // 3.0 km
    await addGroup(browser, "Twenty-two", latitude + 0.198, lon); // 22.0 km
    await addGroup(browser, "Secret", latitude, lon, false);
    const { page } = await phone(browser, lang, { latitude: latitude + 0.0012345, longitude: lon + 0.0012345 });
    await expect(page.getByText(w.whyLocation)).toBeVisible();
    await expect(page.locator(".group-card")).toHaveCount(0);
    const sent = page.waitForRequest("**/api/groups/near");
    await page.getByRole("button", { name: w.showNear }).tap();
    expect((await sent).postDataJSON()).toEqual({ lat: latitude, lon }); // rounded, never the exact spot
    await expect(page.locator(".group-card")).toHaveCount(2);
    await expect(page.locator(".group-card").nth(0)).toContainText("Three");
    await expect(page.locator(".group-card").nth(0)).toContainText(`Park · ${w.km(3)}`);
    await expect(page.locator(".group-card").nth(1)).toContainText(w.km(18));

    // Next time it is there by itself, and follows the person.
    await page.context().setGeolocation({ latitude: latitude + 0.36, longitude: lon });
    await openCommunity(page);
    await expect(page.locator(".group-card")).toHaveCount(1);
    await expect(page.locator(".group-card").nth(0)).toContainText("Twenty-two");
  });
}

test("saying no offers a search, and an empty area invites the first group", async ({ browser }) => {
  const w = community.en;
  const { page, asked } = await phone(browser, "en", undefined, { ...PLACE, lat: 34.15, lon: 77.58 }); // nobody else's test is here
  await page.context().clearPermissions();
  await page.evaluate(() => {
    navigator.geolocation.getCurrentPosition = (_ok, no) => no!({ code: 1 } as GeolocationPositionError);
  });
  await page.getByRole("button", { name: w.showNear }).tap();
  await expect(page.getByText(w.locationOff)).toBeVisible();
  await page.getByLabel(w.orSearch).pressSequentially("Haz", { delay: 30 });
  await expect(page.getByRole("button", { name: PLACE.area })).toBeVisible(); // without Find
  expect(asked).toEqual([{ text: "Haz", lang: "en", typing: true }]); // once, after the last letter
  await page.getByLabel(w.orSearch).fill("");
  await expect(page.getByRole("button", { name: PLACE.area })).toHaveCount(0);
  await page.getByLabel(w.orSearch).fill("Hazratganj");
  await page.getByLabel(w.orSearch).press("Enter");
  expect(asked.at(-1)).toEqual({ text: "Hazratganj", lang: "en" }); // Find, or Enter, asks the map service
  await page.getByRole("button", { name: PLACE.area }).tap();
  await expect(page.getByText(w.noneOpen)).toBeVisible();
  await expect(page.locator(".chosen")).toContainText(PLACE.area);
  await page.getByRole("button", { name: w.change }).tap();
  await expect(page.getByRole("button", { name: w.showNear })).toBeVisible();
});

test("a new group takes its place from my location, rounded, and typing alone isn't enough", async ({ browser }) => {
  const w = community.en;
  const { page, asked } = await phone(browser, "en", { latitude: 26.8512345, longitude: 80.9412345 });
  await page.getByRole("button", { name: w.create }).tap();
  await page.getByLabel(w.name).fill("Lucknow Walkers");
  await page.locator(".pick").first().tap();
  await page.getByLabel(w.orSearch).fill("Anything");
  await page.getByRole("button", { name: w.create }).tap();
  await expect(page.getByText(w.missing)).toBeVisible();
  await page.getByRole("button", { name: w.useLocation }).tap();
  await page.getByRole("button", { name: PLACE.area }).tap();
  expect(asked.at(-1)).toEqual({ lat: 26.85, lon: 80.94, lang: "en" });
  await page.getByRole("button", { name: w.create }).tap();
  await expect(page.getByRole("heading", { name: "Lucknow Walkers" })).toBeVisible();
  await expect(page.getByText(PLACE.area)).toBeVisible();
});

test("the server refuses groups and searches without a real position", async ({ request }) => {
  for (const data of [{}, { lat: "12", lon: 77 }, { lat: 51.5, lon: 0 }, { lat: null, lon: 77 }]) {
    expect((await request.post("/api/groups/near", { data })).status()).toBe(400);
  }
  expect((await request.post("/api/places", { data: { text: "x", lang: "fr" } })).status()).toBe(400);
  expect((await request.post("/api/places", { data: { text: "  ", lang: "en" } })).status()).toBe(400);
});

test("the server suggests places from one letter, in the person's language, without the map service", async ({ request }) => {
  for (const [text, lang, area] of [["j", "en", "Jaipur"], ["ಮೈ", "kn", "ಮೈಸೂರು"], ["જયાનગર", "gu", "Jayanagar"]]) {
    const response = await request.post("/api/places", { data: { text, lang, typing: true } });
    expect(response.status()).toBe(200);
    expect((await response.json()).map((p: { area: string }) => p.area).join("|")).toContain(area);
  }
});

test("the place picker fits 320px with 200% text", async ({ browser }) => {
  const { page } = await phone(browser, "kn");
  await page.setViewportSize({ width: 320, height: 640 });
  await page.addStyleTag({ content: "html { font-size: 250% !important; }" });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByLabel(community.kn.orSearch).fill("x");
  await page.getByRole("button", { name: community.kn.find, exact: true }).tap();
  await expect(page.locator(".places button")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
