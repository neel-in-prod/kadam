import { expect, test, vi } from "vitest";
import { query } from "@/lib/server/db";
import { countVisit } from "@/lib/server/visits";

process.env.KADAM_TEST_DB = "memory://";
const from = (address: string) => new Request("http://kadam.test", { headers: { "x-forwarded-for": address } });
/** How many of `times` requests, all at once, are let through. */
async function allowed(times: number, address: (i: number) => string, kind: "voice" | "speak" = "voice") {
  const results = await Promise.allSettled(Array.from({ length: times }, (_, i) => countVisit(from(address(i)), kind)));
  for (const r of results) if (r.status === "rejected") expect(r.reason).toMatchObject({ problem: "dailyLimit", status: 429 });
  return results.filter((r) => r.status === "fulfilled").length;
}

test("stops one connection, then everyone, even with many requests at once, and starts again the next day", async () => {
  expect(await allowed(130, () => "49.36.1.1")).toBe(100);
  expect(await allowed(130, (i) => `10.0.0.${i}`)).toBe(100); // 200 in all
  expect(await allowed(1, () => "49.36.1.1", "speak")).toBe(1); // counted apart

  const rows = await query<{ visitor: string }>("select visitor from visits");
  expect(JSON.stringify(rows)).not.toContain("49.36");

  vi.useFakeTimers({ now: Date.now() + 24 * 3600_000, toFake: ["Date"] });
  expect(await allowed(1, () => "49.36.1.1")).toBe(1);
  expect(await query("select 1 from visits")).toHaveLength(2); // yesterday's are gone
  vi.useRealTimers();
});

test("one IPv6 connection can't get more by changing the end of its address", async () => {
  expect(await allowed(120, (i) => `2409:40f2:1:2:${i.toString(16)}::1`, "speak")).toBe(100);
});
