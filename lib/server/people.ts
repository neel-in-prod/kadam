import { createHash, randomBytes, randomUUID } from "node:crypto";
import { cookies, headers } from "next/headers";
import type { Problem, Profile } from "@/lib/community";
import { addDays, todayInIndia } from "@/lib/streak";
import { LANGS, MAX_GOAL } from "@/lib/types";
import { query } from "./db";

const COOKIE = "kadam_id";
const YEAR = 365 * 24 * 3600;

/** A request the server won't carry out, with the reason to show. */
export class Refused extends Error {
  constructor(readonly problem: Problem, readonly status = 409) {
    super(problem);
  }
}

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

/** The person this phone belongs to, if it has used groups before. */
export async function whoAmI(): Promise<string | undefined> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return;
  const [person] = await query<{ id: string }>("select id from people where token_hash = $1", [hash(token)]);
  return person?.id;
}

export async function needMe(): Promise<string> {
  const me = await whoAmI();
  if (!me) throw new Refused("gone", 404);
  return me;
}

/** Gives this phone a hidden ID. Scripts on the page can't read it. */
export async function enrol(profile: Profile): Promise<string> {
  const known = await whoAmI();
  if (known) {
    await saveProfile(known, profile);
    return known;
  }
  const id = randomUUID();
  const token = randomBytes(32).toString("base64url");
  await query(
    "insert into people (id, token_hash, name, lang, goal, minutes, minutes_on, streak, streak_ends) values ($1, $2, $3, $4, $5, $6, $7, $8, $9)",
    [id, hash(token), ...values(profile)],
  );
  const secure = (await headers()).get("x-forwarded-proto")?.startsWith("https") ?? false;
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure, path: "/", maxAge: YEAR });
  return id;
}

export async function saveProfile(me: string, profile: Profile) {
  await query(
    "update people set name = $2, lang = $3, goal = $4, minutes = $5, minutes_on = $6, streak = $7, streak_ends = $8 where id = $1",
    [me, ...values(profile)],
  );
}

const values = (p: Profile) => [p.name, p.lang, p.goal, p.minutes, p.date, p.streak, p.streakEnds];

export function readProfile(value: unknown): Profile {
  const p = (value ?? {}) as Profile;
  const name = cleanText(p.name, 30);
  const whole = (n: unknown, max: number) => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= max;
  if (!name || !LANGS.includes(p.lang) || !whole(p.goal, MAX_GOAL) || !whole(p.minutes, 100_000) || p.date !== todayInIndia()) {
    throw new Refused("invalid", 400);
  }
  // No streak can last beyond the end of next week without another complete ring.
  if (!whole(p.streak, 100_000) || !/^\d{4}-\d\d-\d\d$/.test(p.streakEnds) || p.streakEnds > addDays(p.date, 13)) {
    throw new Refused("invalid", 400);
  }
  return { name, lang: p.lang, goal: p.goal, minutes: Math.min(p.minutes, 24 * 60), date: p.date, streak: p.streak, streakEnds: p.streakEnds };
}

/** Plain text without line breaks at the ends or invisible direction marks, which can disguise a name. */
export function cleanText(value: unknown, max: number): string {
  return typeof value === "string" ? value.replace(/[\u0000-\u0009\u000b-\u001f\u202a-\u202e\u2066-\u2069]/g, "").trim().slice(0, max) : "";
}

/** Counts one use against today's limits, for this person and for everyone, so nobody can run up the Sarvam bill. */
export async function spend(me: string, kind: "message" | "listen" | "translate", mine: number, everyone: number, amount = 1) {
  const day = todayInIndia();
  const [allowed] = await query(
    `insert into usage (day, person_id, kind, used)
     select $1, $2::uuid, $3, $4::int where (select coalesce(sum(used), 0) from usage where day = $1 and kind = $3) + $4 <= $6
     on conflict (day, person_id, kind) do update set used = usage.used + $4 where usage.used + $4 <= $5
     returning used`,
    [day, me, kind, amount, mine, everyone],
  );
  if (!allowed) throw new Refused("dailyLimit", 429);
}

/** Runs a request and turns a refusal into its reason. Logs only the kind of error, never what someone wrote. */
export async function handle(work: () => Promise<unknown>): Promise<Response> {
  try {
    return Response.json((await work()) ?? {}, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof Refused) return Response.json({ problem: error.problem }, { status: error.status });
    console.error("groups failed:", error instanceof Error ? error.name : "unknown");
    return Response.json({ problem: "server" satisfies Problem }, { status: 500 });
  }
}

/** The JSON sent. Other content types are refused, so another website's form can't send one. */
export async function body(request: Request): Promise<Record<string, unknown>> {
  if (!request.headers.get("content-type")?.startsWith("application/json")) throw new Refused("invalid", 400);
  const json = await request.json().catch(() => null);
  if (!json || typeof json !== "object") throw new Refused("invalid", 400);
  return json;
}
