import { expect, test, type Browser, type Page } from "@playwright/test";
import type { Lang } from "../../lib/types";
import { todayInIndia } from "../../lib/streak";
import { messages } from "../../messages";
import { community } from "../../messages/community";

// The map service is replaced here. tests/unit/places.test.ts checks how its answers are read.
const JAYANAGAR = { area: "Jayanagar, Bengaluru", detail: "Karnataka", lat: 12.93, lon: 77.58 };

/** A separate phone, already set up, that looks for groups in Jayanagar. */
async function phone(browser: Browser, name: string, lang: Lang = "en", minutes = 0): Promise<Page> {
  const context = await browser.newContext();
  await context.route("**/api/places", (route) => route.fulfill({ json: [JAYANAGAR] }));
  const page = await context.newPage();
  const logs = minutes ? [{ id: "1", activity: "walk", minutes, date: todayInIndia(), at: Date.now() }] : [];
  await page.addInitScript((state) => {
    if (!localStorage.getItem("kadam.v2")) localStorage.setItem("kadam.v2", JSON.stringify(state));
    localStorage.setItem("kadam.near", JSON.stringify({ lat: 12.93, lon: 77.58, area: "Jayanagar" }));
  }, { lang, name, activities: ["walk"], goal: 20, logs });
  await page.goto("/");
  return page;
}

const settle = (page: Page) => page.waitForTimeout(900); // the double-tap guard

async function openCommunity(page: Page, lang: Lang = "en") {
  await settle(page);
  await page.getByRole("button", { name: messages[lang].community }).tap();
  await expect(page.getByRole("heading", { name: community[lang].title })).toBeVisible();
}

/** Makes a group and returns the text of its share link. */
async function createGroup(page: Page, name: string, { lang = "en" as Lang, open = true, max = 20 } = {}) {
  const w = community[lang];
  await openCommunity(page, lang);
  await page.getByRole("button", { name: w.create }).tap();
  await page.getByLabel(w.name).fill(name);
  await page.getByRole("button", { name: messages[lang].activity.walk }).tap();
  await page.getByLabel(w.orSearch).fill("Jayanagar");
  await page.getByRole("button", { name: w.find, exact: true }).tap();
  await page.getByRole("button", { name: JAYANAGAR.area }).tap();
  await page.getByLabel(w.max).fill(String(max));
  if (!open) await page.getByRole("button", { name: w.private }).tap();
  await expect(page.getByText(w.notice)).toBeVisible();
  await page.getByRole("button", { name: w.create }).tap();
  await expect(page.getByRole("heading", { name })).toBeVisible();
  const id = new URL(page.url()).hash.slice("#group=".length);
  const { admin } = await (await page.request.get(`/api/groups/${id}`)).json();
  return { id, link: `/#join=${admin.invite}` };
}

/** Coming back to the app loads what is new, without waiting for the next automatic check. */
const lookAgain = (page: Page) => page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));

const membersTab = (page: Page, lang: Lang = "en") => page.locator(".switch button", { hasText: community[lang].members });

async function join(page: Page, link: string, lang: Lang = "en") {
  await page.goto(link);
  await page.getByRole("button", { name: community[lang].ask }).tap();
  await expect(page.getByText(community[lang].waiting)).toBeVisible();
}

async function accept(admin: Page, name: string, lang: Lang = "en") {
  await membersTab(admin, lang).tap();
  await lookAgain(admin);
  await admin.getByRole("button", { name: `${community[lang].accept}, ${name}` }).tap({ timeout: 15_000 });
  await expect(admin.locator(".member", { hasText: name })).toBeVisible();
}

async function send(page: Page, text: string, lang: Lang = "en") {
  await page.getByLabel(community[lang].write).fill(text);
  await page.getByRole("button", { name: community[lang].send, exact: true }).tap();
  await expect(page.locator(".bubble.mine", { hasText: text })).toBeVisible();
  await expect(page.getByLabel(community[lang].write)).toHaveValue("");
}

for (const lang of ["en", "hi", "kn"] as const) {
  test(`${lang}: create a group, ask to join, accept, and chat`, async ({ browser }) => {
    const w = community[lang];
    const name = `Walk ${lang} ${Date.now()}`;
    const admin = await phone(browser, "Savitri", lang, 12);
    await createGroup(admin, name, { lang });

    const other = await phone(browser, "Ramesh", lang);
    await openCommunity(other, lang);
    await other.locator(".group-card", { hasText: name }).tap();
    await expect(other.locator(".messages")).toBeHidden(); // not before joining
    await other.getByRole("button", { name: w.ask }).tap();
    await expect(other.getByText(w.waiting)).toBeVisible();

    await accept(admin, "Ramesh", lang);
    await expect(admin.locator(".member", { hasText: "Savitri" })).toContainText(w.minutes(12, 20));

    await lookAgain(other);
  await expect(other.locator(".messages")).toBeVisible({ timeout: 15_000 });
    await send(other, "123 👍", lang);
    await admin.locator(".switch button", { hasText: w.chat }).tap();
    await expect(admin.locator(".bubble", { hasText: "123 👍" })).toContainText("Ramesh", { timeout: 10_000 });
  });
}

test("the tabs are pictures with names for screen readers, and Back always returns Home", async ({ browser }) => {
  const page = await phone(browser, "Savitri");
  await settle(page);
  const tabs = page.locator(".tabs button");
  await expect(tabs).toHaveCount(3);
  expect(await tabs.evaluateAll((all) => all.map((b) => b.getAttribute("aria-label")))).toEqual(["Today", "Community", "Explore"]);
  expect(await tabs.allInnerTexts()).toEqual(["", "", ""]);
  await tabs.nth(1).tap();
  await page.getByRole("button", { name: "Leaderboard" }).tap();
  await expect(page.getByText(community.en.boardEmpty)).toBeVisible();
  await settle(page);
  await tabs.nth(2).tap();
  await expect(page.getByRole("heading", { name: "Explore" })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("heading", { name: messages.en.greeting("Savitri") })).toBeVisible();
});

/** Joins and is accepted through the server, to fill a group quickly. */
async function addMember(browser: Browser, admin: Page, id: string, invite: string, name: string, streak: number, streakEnds = todayInIndia()) {
  const { request } = await browser.newContext({ baseURL: "http://localhost:3210" });
  const profile = { name, lang: "en", goal: 20, minutes: 0, date: todayInIndia(), streak, streakEnds };
  expect((await request.post(`/api/groups/${invite}`, { data: { action: "ask", profile } })).status()).toBe(200);
  const { admin: desk } = await (await admin.request.get(`/api/groups/${id}`)).json();
  const person = desk.requests.find((p: { name: string }) => p.name === name).id;
  await admin.request.post(`/api/groups/${id}`, { data: { action: "accept", person } });
  return { request, profile };
}
const inviteOf = (link: string) => link.split("=")[1];

for (const lang of ["en", "hi", "kn"] as const) {
  test(`${lang}: the leaderboard ranks everyone in my groups by streak`, async ({ browser }) => {
    const w = community[lang];
    const me = await phone(browser, "Savitri", lang, 5); // a 1 day streak
    const walk = await createGroup(me, "Walkers", { lang });
    const board = me.locator(".rank");
    const openBoard = async () => {
      await me.goto("/");
      await openCommunity(me, lang);
      await me.getByRole("button", { name: w.leaderboard }).tap();
    };
    await openBoard();
    await expect(me.getByText(w.boardAlone)).toBeVisible();

    await addMember(browser, me, walk.id, inviteOf(walk.link), "Ramesh", 14);
    await addMember(browser, me, walk.id, inviteOf(walk.link), "Meena", 1);
    await addMember(browser, me, walk.id, inviteOf(walk.link), "Lapsed", 30, "2026-01-01"); // it ended while the phone was off
    await openBoard();
    await expect(board).toHaveCount(4);
    await expect(board.nth(0)).toContainText("Ramesh");
    await expect(me.locator(".place")).toHaveText(["1", "2", "2", ""]);
    await expect(me.locator(".rank[data-me]")).toContainText(w.you);
    await expect(me.getByText(w.place(2, 4))).toBeVisible();
    await expect(board.nth(3)).toContainText(w.notStarted);
    await expect(board.nth(0)).not.toContainText("Walkers"); // one group, so no names

    await me.goto("/");
    const yoga = await createGroup(me, "Morning Yoga in Jayanagar 4th Block Park", { lang });
    await addMember(browser, me, yoga.id, inviteOf(yoga.link), "Zoya", 40);
    await openBoard();
    await expect(board).toHaveCount(5); // me once, though I'm in both
    await expect(board.nth(0)).toContainText("Morning Yoga");
    await expect(board.nth(1)).toContainText("Walkers");
    const fits = () => me.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    expect(await fits()).toBe(true);
    await me.setViewportSize({ width: 320, height: 568 });
    await me.addStyleTag({ content: "html { font-size: 200% !important; }" });
    expect(await fits()).toBe(true);
  });
}

test("the leaderboard shows ten and me, then everyone, and only to members", async ({ browser }) => {
  const me = await phone(browser, "Savitri", "en", 5);
  const { id, link } = await createGroup(me, `Big ${Date.now()}`);
  const added = [];
  for (let i = 1; i <= 12; i++) added.push(await addMember(browser, me, id, inviteOf(link), `Walker ${i}`, i + 1));
  const waiting = await phone(browser, "Waiting", "en", 5);
  await join(waiting, link);

  await me.goto("/");
  await openCommunity(me);
  await me.getByRole("button", { name: "Leaderboard" }).tap();
  await expect(me.locator(".rank")).toHaveCount(11);
  await expect(me.locator(".rank").last()).toHaveAttribute("data-me", "true");
  await me.getByRole("button", { name: "Show everyone" }).tap();
  await expect(me.locator(".rank")).toHaveCount(13);
  await expect(me.getByText("Waiting")).toBeHidden(); // not accepted yet

  await waiting.goto("/");
  await openCommunity(waiting);
  await waiting.getByRole("button", { name: "Leaderboard" }).tap();
  await expect(waiting.getByText(community.en.boardEmpty)).toBeVisible();

  // Removed people lose it at once, and nobody can claim a streak that never ends.
  const { request, profile } = added[0];
  const ask = (data: object) => request.post("/api/leaderboard", { data });
  expect(await (await ask({ profile })).json()).toHaveLength(13);
  expect((await ask({ profile: { ...profile, streakEnds: "2099-01-01" } })).status()).toBe(400);
  await request.post(`/api/groups/${id}`, { data: { action: "leave" } });
  expect(await (await ask({ profile })).json()).toEqual([]);
});

test("a private group is only reachable by its link, which also works before setup", async ({ browser }) => {
  const name = `Secret ${Date.now()}`;
  const { id, link } = await createGroup(await phone(browser, "Savitri"), name, { open: false });

  const other = await (await browser.newContext()).newPage();
  expect((await other.request.get(`/api/groups/${id}`)).status()).toBe(404);
  expect(await (await other.request.get("/api/groups")).text()).not.toContain(name);

  await other.goto(link);
  await other.getByLabel(messages.en.nameTitle).fill("Meena");
  await other.getByRole("button", { name: messages.en.activity.walk }).tap();
  await other.getByRole("button", { name: messages.en.minutes(10), exact: true }).tap();
  await other.getByRole("button", { name: messages.en.start }).tap();
  await expect(other.getByRole("heading", { name })).toBeVisible();
  await expect(other.getByText("Savitri")).toBeHidden(); // no names before joining
  await other.goBack();
  await expect(other.getByRole("heading", { name: "Community" })).toBeVisible();
});

test("the admin can remove, block and unblock, and nobody else can", async ({ browser }) => {
  const admin = await phone(browser, "Savitri");
  const { id, link } = await createGroup(admin, `Rules ${Date.now()}`);
  const other = await phone(browser, "Ramesh");
  await join(other, link);
  await accept(admin, "Ramesh");
  const details = await (await admin.request.get(`/api/groups/${id}`)).json();
  const [savitri, ramesh] = ["Savitri", "Ramesh"].map((n) => details.members.find((m: { name: string }) => m.name === n).id);

  const post = (page: Page, data: object, path = "") => page.request.post(`/api/groups/${id}${path}`, { data });
  for (const action of ["remove", "block", "handover", "delete", "accept"]) {
    expect((await post(other, { action, person: savitri })).status(), action).toBe(404);
  }
  expect((await (await post(admin, { action: "leave" })).json()).problem).toBe("handOverFirst");

  await admin.getByRole("button", { name: "Manage Ramesh" }).tap();
  await admin.getByRole("button", { name: "Block" }).tap();
  await expect(admin.getByRole("button", { name: "Unblock, Ramesh" })).toBeVisible();
  await lookAgain(other);
  await expect(other.getByText("You can't join this group.")).toBeVisible({ timeout: 15_000 });
  expect((await (await post(other, { action: "ask", profile: { name: "Ramesh", lang: "en", goal: 20, minutes: 0, date: todayInIndia(), streak: 0, streakEnds: todayInIndia() } })).json()).problem).toBe("blocked");
  expect((await post(other, { action: "send", text: "hi", lang: "en" }, "/messages")).status()).toBe(404);
  // Leaving must not clear the block.
  await post(other, { action: "leave" });
  expect((await (await other.request.get(`/api/groups/${id}`)).json()).status).toBe("blocked");

  await admin.getByRole("button", { name: "Unblock, Ramesh" }).tap();
  await lookAgain(other);
  await expect(other.getByRole("button", { name: "Ask to join" })).toBeVisible({ timeout: 15_000 });
  await other.getByRole("button", { name: "Ask to join" }).tap();
  await accept(admin, "Ramesh");

  // Hand over, then the first admin can leave.
  await admin.getByRole("button", { name: "Manage Ramesh" }).tap();
  await admin.getByRole("button", { name: "Make admin" }).tap();
  await admin.getByRole("button", { name: "Leave group" }).tap();
  await admin.getByRole("dialog").getByRole("button", { name: "Leave group" }).tap();
  await expect(admin.getByRole("heading", { name: "Community" })).toBeVisible();
  expect((await (await post(other, { action: "remove", person: ramesh })).json()).problem).toBe("invalid"); // yourself
  await membersTab(other).tap();
  await lookAgain(other);
  await other.getByRole("button", { name: "Delete group" }).tap({ timeout: 15_000 });
  await other.getByRole("dialog").getByRole("button", { name: "Cancel" }).tap();
  expect((await other.request.get(`/api/groups/${id}`)).status()).toBe(200);
  await other.getByRole("button", { name: "Delete group" }).tap();
  await other.getByRole("dialog").getByRole("button", { name: "Delete group" }).tap();
  await expect.poll(async () => (await other.request.get(`/api/groups/${id}`)).status()).toBe(404);
});

test("a full group turns people away, and five groups is the most", async ({ browser }) => {
  const admin = await phone(browser, "Savitri");
  const { id, link } = await createGroup(admin, `Tiny ${Date.now()}`, { max: 2 });
  const [a, b] = [await phone(browser, "Ramesh"), await phone(browser, "Meena")];
  await join(a, link);
  await join(b, link);
  await accept(admin, "Ramesh");
  await admin.getByRole("button", { name: "Accept, Meena" }).tap();
  await expect(admin.getByText("This group is full.")).toBeVisible();
  await b.getByRole("button", { name: "Cancel request" }).tap();
  await expect(b.getByText("This group is full.")).toBeVisible();

  const profile = { name: "Savitri", lang: "en", goal: 20, minutes: 0, date: todayInIndia(), streak: 0, streakEnds: todayInIndia() };
  const make = () => admin.request.post("/api/groups", { data: { name: "More", activity: "walk", area: "Jayanagar", lat: 12.93, lon: 77.58, max: 5, public: false, profile } });
  for (let i = 0; i < 4; i++) expect((await make()).status()).toBe(200);
  expect((await (await make()).json()).problem).toBe("tooMany");
  expect((await a.request.get(`/api/groups/${id}`)).status()).toBe(200);
});

test("messages can be deleted and reported, and the admin decides", async ({ browser }) => {
  const admin = await phone(browser, "Savitri");
  const { id, link } = await createGroup(admin, `Chat ${Date.now()}`);
  const [ramesh, meena] = [await phone(browser, "Ramesh"), await phone(browser, "Meena")];
  await join(ramesh, link);
  await join(meena, link);
  await accept(admin, "Ramesh");
  await admin.getByRole("button", { name: "Accept, Meena" }).tap();
  await lookAgain(ramesh);
  await expect(ramesh.locator(".messages")).toBeVisible({ timeout: 15_000 });
  await lookAgain(meena);
  await expect(meena.locator(".messages")).toBeVisible({ timeout: 15_000 });

  await send(ramesh, "First words");
  await send(ramesh, "Rude words");
  await ramesh.locator(".bubble", { hasText: "First words" }).getByRole("button").tap();
  await expect(ramesh.getByRole("button", { name: "Report message" })).toBeHidden(); // your own
  await ramesh.getByRole("button", { name: "Delete message" }).tap();
  await expect(ramesh.locator(".bubble.deleted")).toHaveCount(1);

  const rude = meena.locator(".bubble", { hasText: "Rude words" });
  await expect(rude).toBeVisible({ timeout: 10_000 });
  await expect(meena.locator(".bubble.deleted")).toHaveCount(1);
  await rude.getByRole("button", { name: "Options for the message from Ramesh" }).tap();
  await expect(meena.getByRole("button", { name: "Delete message" })).toBeHidden(); // not the admin
  await meena.getByRole("button", { name: "Report message" }).tap();
  await expect(meena.getByText("It has been reported.")).toBeVisible();

  await lookAgain(admin);
  await expect(admin.getByRole("heading", { name: "Reported messages" })).toBeVisible({ timeout: 15_000 });
  await admin.getByRole("button", { name: "Delete message" }).tap();
  await expect(meena.locator(".bubble.deleted")).toHaveCount(2, { timeout: 10_000 });
  expect(await (await meena.request.get(`/api/groups/${id}/messages?lang=en`)).text()).not.toContain("Rude words");

  // A report about the admin doesn't reach the admin.
  await admin.locator(".switch button", { hasText: "Chat" }).tap();
  await send(admin, "Admin words");
  await meena.locator(".bubble", { hasText: "Admin words" }).getByRole("button").tap({ timeout: 10_000 });
  await meena.getByRole("button", { name: "Report message" }).tap();
  await expect(meena.getByText("It has been reported.")).toBeVisible();
  expect((await (await admin.request.get(`/api/groups/${id}`)).json()).admin.reports).toHaveLength(0);
});

test("messages arrive translated, with the original one tap away, and older ones on request", async ({ browser }) => {
  const admin = await phone(browser, "Savitri", "hi");
  const { id, link } = await createGroup(admin, `Languages ${Date.now()}`, { lang: "hi" });
  for (let i = 1; i <= 35; i++) {
    await admin.request.post(`/api/groups/${id}/messages`, { data: { action: "send", text: `संदेश ${i}`, lang: "hi" } });
  }
  const other = await phone(browser, "Ramesh");
  // Stands in for Mayura, which the tests don't call.
  const asked: number[][] = [];
  await other.route("**/translate", async (route) => {
    const { ids } = route.request().postDataJSON() as { ids: number[] };
    asked.push(ids);
    await route.fulfill({ json: Object.fromEntries(ids.map((i) => [i, `Message in English ${i}`])) });
  });
  await join(other, link);
  await accept(admin, "Ramesh", "hi");

  await lookAgain(other);
  await expect(other.locator(".bubble")).toHaveCount(30, { timeout: 15_000 });
  const last = other.locator(".bubble").last();
  await expect(last).toContainText("Message in English");
  await expect(last).toContainText("Translated");
  await expect(last).toBeInViewport();
  await last.getByRole("button", { name: "See original" }).tap();
  await expect(last).toContainText("संदेश 35");
  expect(asked).toHaveLength(1);
  expect(asked[0]).toHaveLength(30);

  await other.getByRole("button", { name: "Older messages" }).tap();
  await expect(other.locator(".bubble")).toHaveCount(35);
  await expect(other.getByRole("button", { name: "Older messages" })).toBeHidden();
  const first = other.locator(".bubble").first();
  await expect(first).toContainText("संदेश 1");
  expect(asked).toHaveLength(1); // older ones wait for a tap
  await first.getByRole("button", { name: "Translate" }).tap();
  await expect(first).toContainText("Message in English");
});

test("without Mayura the original is shown, with a button to try again", async ({ browser }) => {
  const admin = await phone(browser, "Savitri", "kn");
  const { link } = await createGroup(admin, `Down ${Date.now()}`, { lang: "kn" });
  await send(admin, "ನಮಸ್ಕಾರ", "kn");
  const other = await phone(browser, "Ramesh");
  await join(other, link);
  await accept(admin, "Ramesh", "kn");
  await lookAgain(other);
  const bubble = other.locator(".bubble", { hasText: "ನಮಸ್ಕಾರ" });
  await expect(bubble.getByRole("button", { name: "Translate" })).toBeVisible({ timeout: 20_000 });
});

test("a spoken message waits in the box until it is sent", async ({ browser }) => {
  const page = await phone(browser, "Savitri");
  await createGroup(page, `Voice ${Date.now()}`);
  await page.route("**/api/transcribe", (route) => route.fulfill({ json: { text: "See you at six" } }));
  await page.getByRole("button", { name: "Speak your message" }).tap();
  await page.locator(".mic-small.listening").tap({ timeout: 10_000 });
  await expect(page.getByLabel("Write a message")).toHaveValue("See you at six", { timeout: 15_000 });
  await expect(page.locator(".bubble")).toHaveCount(0);
  await page.getByRole("button", { name: "Send", exact: true }).tap();
  await expect(page.locator(".bubble.mine", { hasText: "See you at six" })).toBeVisible();
});

test("a dot shows new messages, and reading them clears it", async ({ browser }) => {
  const admin = await phone(browser, "Savitri");
  const { id, link } = await createGroup(admin, `Dot ${Date.now()}`);
  const other = await phone(browser, "Ramesh");
  await join(other, link);
  await accept(admin, "Ramesh");
  await lookAgain(other);
  await expect(other.locator(".messages")).toBeVisible({ timeout: 15_000 });
  await other.goto("/");
  await expect(other.locator(".tabs .dot")).toBeHidden();
  await admin.request.post(`/api/groups/${id}/messages`, { data: { action: "send", text: "Hello", lang: "en" } });
  await other.reload();
  await expect(other.locator(".tabs .dot")).toBeVisible();
  await other.getByRole("button", { name: "Community, something new" }).tap();
  await other.locator(".group-card", { has: other.locator(".dot") }).tap();
  await expect(other.locator(".bubble", { hasText: "Hello" })).toBeVisible();
  await other.goBack();
  await expect(other.locator(".tabs .dot")).toBeHidden();
});

test("nothing is sent to the server before someone uses groups", async ({ page }) => {
  const calls: string[] = [];
  page.on("request", (r) => r.url().includes("/api/") && calls.push(r.url()));
  await page.addInitScript(() => localStorage.setItem("kadam.v2", JSON.stringify({ lang: "en", name: "Savitri", activities: ["walk"], goal: 10, logs: [] })));
  await page.goto("/");
  await page.waitForTimeout(2000);
  expect(calls).toEqual([]);
});

for (const lang of ["en", "hi", "kn"] as const) {
  test(`${lang}: the group screens fit a small phone with large text`, async ({ browser }) => {
    const w = community[lang];
    const page = await phone(browser, "Savitri", lang, 5);
    await createGroup(page, `Aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa ${lang}`, { lang });
    await send(page, "Averyveryveryverylongwordwithoutanyspacesatallinit 1", lang);
    await page.setViewportSize({ width: 320, height: 568 });
    await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
    const fits = async (where: string) =>
      expect(await page.evaluate(() => document.documentElement.scrollWidth), where).toBeLessThanOrEqual(320);
    await fits("chat");
    await page.getByRole("button", { name: w.options(w.you) }).tap();
    await fits("options");
    await page.getByRole("button", { name: w.cancel }).tap();
    await membersTab(page, lang).tap();
    await fits("members");
    await page.goBack();
    await expect(page.locator(".group-card").first()).toBeVisible();
    await fits("list");
    await page.getByRole("button", { name: w.leaderboard }).tap();
    await expect(page.locator(".rank")).toHaveCount(1);
    await fits("leaderboard");
    await page.getByRole("button", { name: w.groups, exact: true }).tap();
    await page.getByRole("button", { name: w.create }).tap();
    await fits("form");
  });
}
