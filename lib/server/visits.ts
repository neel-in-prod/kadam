import { createHmac } from "node:crypto";
import { todayInIndia } from "@/lib/streak";
import { query } from "./db";
import { Refused } from "./people";

// 200 spoken questions and 200 spoken replies cost about ₹50.
const voice = Number(process.env.VOICE_PER_DAY) || 200;
/** Uses a day: from one internet connection, and by everyone. */
const LIMITS = {
  voice: [Math.ceil(voice / 2), voice],
  speak: [Math.ceil(voice / 2), voice],
  places: [100, 5000],
};

/**
 * The mic works without joining a group, so there is no person to count. This counts internet connections instead,
 * under a code that can't be turned back into the address, is different each day, and is deleted after it.
 */
function visitor(request: Request, day: string): string {
  const address = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "";
  const home = address.split(":").slice(0, 4).join(":"); // one IPv6 connection has many addresses, with the same start
  return createHmac("sha256", process.env.SARVAM_API_KEY ?? "").update(`${day} ${home}`).digest("hex");
}

/** Adds one use, unless that passes the limit. One statement, so many requests at once can't slip through. */
async function count(day: string, who: string, kind: string, limit: number): Promise<number> {
  const [row] = await query<{ used: number }>(
    `insert into visits (day, visitor, kind, used) values ($1, $2, $3, 1)
     on conflict (day, visitor, kind) do update set used = visits.used + 1 where visits.used < $4 returning used`,
    [day, who, kind, limit],
  );
  if (!row) throw new Refused("dailyLimit", 429);
  return row.used;
}

/** Call this before anything that costs money or uses up a shared service. */
export async function countVisit(request: Request, kind: keyof typeof LIMITS) {
  const day = todayInIndia();
  const [mine, everyone] = LIMITS[kind];
  await count(day, visitor(request, day), kind, mine);
  if ((await count(day, "everyone", kind, everyone)) === 1) await query("delete from visits where day < $1", [day]);
}
