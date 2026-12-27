import { randomBytes, randomUUID } from "node:crypto";
import {
  AREA_LENGTH, inIndia, isForeign, MAX_GROUPS, MAX_MEMBERS, MESSAGE_LENGTH, MIN_MEMBERS, NAME_LENGTH, NEAR_KM, PAGE, rank,
  type Fellow, type GroupAction, type GroupCard, type GroupDetails, type Member, type Message, type NewGroup, type Person, type Position, type Ranked, type Report, type Status,
} from "@/lib/community";
import { todayInIndia } from "@/lib/streak";
import { ACTIVITIES, type Lang } from "@/lib/types";
import { translate } from "@/lib/sarvam";
import { query } from "./db";
import { cleanText, Refused, spend } from "./people";

type Group = GroupCard & { admin_id: string; invite: string };

/** One group as one person sees it. $1 is that person, or null. */
const GROUP = `
  select g.id, g.name, g.activity, g.area, g.max_members as max, g.public, g.admin_id, g.invite, g.lat, g.lon,
    (select count(*)::int from members where group_id = g.id and status = 'member') as count,
    coalesce(m.status, 'none') as status,
    coalesce(m.status = 'member' and (
      m.read_id is null
      or exists (select 1 from messages x where x.group_id = g.id and x.id > m.read_id and x.person_id <> $1 and not x.deleted)
      or (g.admin_id = $1 and (
        exists (select 1 from members x where x.group_id = g.id and x.status = 'pending')
        or exists (select 1 from reports r join messages x on x.id = r.message_id where x.group_id = g.id and x.person_id <> $1)
      ))
    ), false) as news
  from groups g left join members m on m.group_id = g.id and m.person_id = $1`;

const card = ({ id, name, activity, area, max, public: open, count, status, news }: Group): GroupCard =>
  ({ id, name, activity, area, max, public: open, count, status, news });

export async function myGroups(me: string | undefined): Promise<GroupCard[]> {
  if (!me) return [];
  return (await query<Group>(`${GROUP} where m.status in ('pending', 'member') order by g.created_at desc`, [me])).map(card);
}

/** Public groups this person could join, nearest first. */
export async function groupsNear(me: string | undefined, { lat, lon }: Position): Promise<GroupCard[]> {
  const groups = await query<Group & { km: number }>(
    `select * from (
       select *, 12742 * asin(sqrt(least(1, power(sin(radians(lat - $2::float8) / 2), 2)
         + cos(radians(lat)) * cos(radians($2::float8)) * power(sin(radians(lon - $3::float8) / 2), 2)))) as km
       from (${GROUP} where g.public and m.status is null and g.lat is not null) open
     ) near where km <= $4 order by km limit 100`,
    [me ?? null, lat, lon, NEAR_KM],
  );
  return groups.map((g) => ({ ...card(g), km: Math.max(1, Math.round(g.km)) })); // positions are rounded to about 1 km
}

export function readPosition(value: Record<string, unknown>): Position {
  const { lat, lon } = value as Position;
  if (typeof lat !== "number" || typeof lon !== "number" || !inIndia({ lat, lon })) throw new Refused("invalid", 400);
  return { lat, lon };
}

export async function hasNews(me: string): Promise<{ inGroup: boolean; news: boolean }> {
  const mine = await query<Group>(`${GROUP} where m.status in ('pending', 'member')`, [me]);
  return { inGroup: mine.length > 0, news: mine.some((g) => g.news) };
}

/** `key` is a group's ID or the token from its link. A private group is found by ID only by people already in it. */
async function find(me: string | undefined, key: string): Promise<Group> {
  const byId = /^[0-9a-f-]{36}$/.test(key);
  const [group] = await query<Group>(`${GROUP} where ${byId ? "g.id" : "g.invite"} = $2`, [me ?? null, key]);
  if (!group || (byId && !group.public && group.status === "none")) throw new Refused("gone", 404);
  return group;
}

async function findAsMember(me: string, key: string): Promise<Group> {
  const group = await find(me, key);
  if (group.status !== "member") throw new Refused("gone", 404);
  return group;
}

export async function groupDetails(me: string | undefined, key: string): Promise<GroupDetails> {
  const group = await find(me, key);
  if (group.status !== "member") return card(group);
  const [people, reports] = await Promise.all([
    query<Omit<Member, "admin" | "me"> & { status: Status }>(
      `select p.id, p.name, p.goal, case when p.minutes_on = $2 then p.minutes else 0 end as minutes, m.status
       from members m join people p on p.id = m.person_id where m.group_id = $1 order by m.since`,
      [group.id, todayInIndia()],
    ),
    group.admin_id === me
      ? query<{ id: number; text: string; person: string; name: string }>(
          `select distinct on (x.id) x.id, r.text, p.id as person, p.name from reports r
           join messages x on x.id = r.message_id join people p on p.id = x.person_id
           where x.group_id = $1 and x.person_id <> $2 order by x.id`,
          [group.id, me],
        )
      : [],
  ]);
  const having = (status: Status): Person[] => people.filter((p) => p.status === status).map(({ id, name }) => ({ id, name }));
  const members = people
    .filter((p) => p.status === "member")
    .map(({ id, name, minutes, goal }): Member => ({ id, name, minutes, goal, admin: id === group.admin_id, me: id === me }));
  return {
    ...card(group),
    members,
    ...(group.admin_id === me && {
      admin: {
        invite: group.invite,
        requests: having("pending"),
        blocked: having("blocked"),
        reports: reports.map((r): Report => ({ id: r.id, text: r.text, by: { id: r.person, name: r.name } })),
      },
    }),
  };
}

/** Everyone in this person's groups, once each, ranked by streak. */
export async function leaderboard(me: string): Promise<Ranked[]> {
  const people = await query<Fellow>(
    `select p.id, p.name, case when p.streak_ends >= $2 then p.streak else 0 end as streak,
       json_agg(g.name order by g.name) as groups, p.id = $1 as me
     from members mine
     join members m on m.group_id = mine.group_id and m.status = 'member'
     join people p on p.id = m.person_id
     join groups g on g.id = m.group_id
     where mine.person_id = $1 and mine.status = 'member' group by p.id`,
    [me, todayInIndia()],
  );
  return rank(people);
}

export function readNewGroup(value: Record<string, unknown>): NewGroup {
  const name = cleanText(value.name, NAME_LENGTH);
  const area = cleanText(value.area, AREA_LENGTH);
  const { activity, max } = value as NewGroup;
  const ok = name && area && ACTIVITIES.includes(activity) && Number.isInteger(max) && max >= MIN_MEMBERS && max <= MAX_MEMBERS;
  if (!ok || typeof value.public !== "boolean") throw new Refused("invalid", 400);
  return { name, area, activity, max, public: value.public, ...readPosition(value) };
}

/** Only if this person has room for another group. */
const HAS_ROOM = `(select count(*) from members where person_id = $2 and status in ('pending', 'member')) < ${MAX_GROUPS}`;

export async function createGroup(me: string, g: NewGroup): Promise<{ id: string }> {
  const id = randomUUID();
  const [made] = await query(
    `with made as (
       insert into groups (id, admin_id, name, activity, area, max_members, public, invite, lat, lon)
       select $1::uuid, $2::uuid, $3, $4, $5, $6::int, $7::boolean, $8, $9::float8, $10::float8 where ${HAS_ROOM} returning id
     )
     insert into members (group_id, person_id, status, read_id) select id, $2::uuid, 'member', 0 from made returning group_id`,
    [id, me, g.name, g.activity, g.area, g.max, g.public, randomBytes(16).toString("base64url"), g.lat, g.lon],
  );
  if (!made) throw new Refused("tooMany");
  return { id };
}

export async function act(me: string, key: string, action: GroupAction, person: string): Promise<{ id: string }> {
  const group = await find(me, key);
  const { id } = group;
  const isAdmin = group.admin_id === me;

  if (action === "ask") {
    if (group.status === "blocked") throw new Refused("blocked");
    if (group.count >= group.max) throw new Refused("full");
    if (group.status !== "none") return { id };
    const [asked] = await query(
      `insert into members (group_id, person_id, status) select $1::uuid, $2::uuid, 'pending' where ${HAS_ROOM}
       on conflict do nothing returning group_id`,
      [id, me],
    );
    if (!asked) throw new Refused("tooMany");
    return { id };
  }
  if (action === "leave") {
    if (isAdmin) throw new Refused("handOverFirst");
    // A blocked person stays blocked.
    await query("delete from members where group_id = $1 and person_id = $2 and status <> 'blocked'", [id, me]);
    return { id };
  }

  if (!isAdmin) throw new Refused("gone", 404);
  if (action === "delete") {
    await query("delete from groups where id = $1", [id]);
    return { id };
  }
  if (person === me || !/^[0-9a-f-]{36}$/.test(person)) throw new Refused("invalid", 400);
  switch (action) {
    case "accept": {
      if (group.count >= group.max) throw new Refused("full");
      await query("update members set status = 'member', since = now() where group_id = $1 and person_id = $2 and status = 'pending'", [id, person]);
      break;
    }
    case "decline":
      await query("delete from members where group_id = $1 and person_id = $2 and status = 'pending'", [id, person]);
      break;
    case "remove":
      await query("delete from members where group_id = $1 and person_id = $2 and status = 'member'", [id, person]);
      break;
    case "block":
      await query("update members set status = 'blocked' where group_id = $1 and person_id = $2", [id, person]);
      break;
    case "unblock":
      await query("delete from members where group_id = $1 and person_id = $2 and status = 'blocked'", [id, person]);
      break;
    case "handover": {
      const [done] = await query(
        `update groups set admin_id = $2::uuid where id = $1
         and exists (select 1 from members where group_id = $1 and person_id = $2::uuid and status = 'member') returning id`,
        [id, person],
      );
      if (!done) throw new Refused("gone", 404);
      break;
    }
    default:
      throw new Refused("invalid", 400);
  }
  return { id };
}

type Saved = { id: number; person: string; name: string; sender: Lang; text: string; deleted: boolean; at: number; translation: string | null };

/** A page of messages, oldest first. Without `before`, the newest page, which also marks the chat as read. */
export async function readMessages(me: string, key: string, lang: Lang, before?: number): Promise<{ messages: Message[]; more: boolean }> {
  const group = await findAsMember(me, key);
  const rows = await query<Saved>(
    `select x.id, p.id as person, p.name, x.lang as sender, x.text, x.deleted,
       (extract(epoch from x.created_at) * 1000)::float8 as at, t.text as translation
     from messages x join people p on p.id = x.person_id
     left join translations t on t.message_id = x.id and t.lang = $2
     where x.group_id = $1 and ($3::int is null or x.id < $3::int) order by x.id desc limit ${PAGE + 1}`,
    [group.id, lang, before ?? null],
  );
  if (!before) {
    await query("update members set read_id = $3 where group_id = $1 and person_id = $2 and read_id is distinct from $3", [group.id, me, rows[0]?.id ?? 0]);
  }
  const messages = rows.slice(0, PAGE).reverse().map((r): Message => {
    const mine = r.person === me;
    const translation = r.translation && r.translation !== r.text ? r.translation : undefined;
    return {
      id: r.id, by: { id: r.person, name: r.name }, mine, text: r.text, deleted: r.deleted, at: r.at, translation,
      foreign: !mine && !r.deleted && r.translation === null && isForeign(r.text, r.sender, lang),
    };
  });
  return { messages, more: rows.length > PAGE };
}

export async function sendMessage(me: string, key: string, lang: Lang, value: unknown) {
  const group = await findAsMember(me, key);
  const text = cleanText(value, MESSAGE_LENGTH);
  if (!text) throw new Refused("invalid", 400);
  await spend(me, "message", 200, 5000);
  await query("insert into messages (group_id, person_id, lang, text) values ($1, $2, $3, $4)", [group.id, me, lang, text]);
}

/** People delete their own messages, and the admin any. The words are really gone, not only hidden. */
export async function deleteMessage(me: string, key: string, message: number) {
  const group = await findAsMember(me, key);
  const [gone] = await query(
    `update messages set text = '', deleted = true where id = $1 and group_id = $2 and (person_id = $3 or $4::boolean) returning id`,
    [message, group.id, me, group.admin_id === me],
  );
  if (!gone) throw new Refused("gone", 404);
  await query("delete from translations where message_id = $1", [message]);
  // A report about the admin's own message stays, with a copy of the words, for the Kadam team.
  await query("delete from reports r using messages x where x.id = r.message_id and x.id = $1 and x.person_id <> $2", [message, group.admin_id]);
}

export async function reportMessage(me: string, key: string, message: number) {
  const group = await findAsMember(me, key);
  await query(
    `insert into reports (message_id, person_id, text)
     select id, $2::uuid, text from messages where id = $1 and group_id = $3 and person_id <> $2::uuid and not deleted on conflict do nothing`,
    [message, me, group.id],
  );
}

/** The admin looked at a reported message and keeps it. */
export async function dismissReport(me: string, key: string, message: number) {
  const group = await findAsMember(me, key);
  if (group.admin_id !== me) throw new Refused("gone", 404);
  await query(
    "delete from reports r using messages x where x.id = r.message_id and x.id = $1 and x.group_id = $2 and x.person_id <> $3",
    [message, group.id, me],
  );
}

/** Translates messages into the reader's language. Each is translated once per language, then kept for everyone. */
export async function translateMessages(me: string, key: string, lang: Lang, ids: number[]): Promise<Record<number, string>> {
  const group = await findAsMember(me, key);
  const rows = await query<{ id: number; text: string; translation: string | null }>(
    `select x.id, x.text, t.text as translation from messages x left join translations t on t.message_id = x.id and t.lang = $3
     where x.group_id = $1 and x.id = any($2::int[]) and not x.deleted`,
    [group.id, ids, lang],
  );
  const done = Object.fromEntries(rows.filter((r) => r.translation !== null).map((r) => [r.id, r.translation!]));
  const waiting = rows.filter((r) => r.translation === null);
  if (waiting.length) await spend(me, "translate", 500, 3000, waiting.length);
  // Five at a time, to stay clear of Sarvam's limit per minute. One that fails is left out, and the original stays.
  const work = async () => {
    for (let r = waiting.pop(); r; r = waiting.pop()) {
      const text = await translate(r.text, lang).catch(() => null);
      if (!text) continue;
      done[r.id] = text;
      await query(
        "insert into translations (message_id, lang, text) select id, $2, $3 from messages where id = $1 and not deleted on conflict do nothing",
        [r.id, lang, text],
      );
    }
  };
  await Promise.all(Array.from({ length: 5 }, work));
  return done;
}
