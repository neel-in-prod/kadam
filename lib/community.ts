import { LANGS, type Activity, type Lang } from "./types";

// Shared by the phone and the server.
export const MAX_GROUPS = 5; // that one person can be in or waiting for
export const MIN_MEMBERS = 2;
export const MAX_MEMBERS = 50;
export const NAME_LENGTH = 40;
export const AREA_LENGTH = 100;
/** How far away a public group may be. */
export const NEAR_KM = 10;
export const MESSAGE_LENGTH = 500;
/** Messages loaded at a time. Only the newest page is translated without asking. */
export const PAGE = 30;

/**
 * What the group sees about someone, sent from their phone. `date` stops yesterday's minutes counting as today's,
 * and `streakEnds` stops a streak from outliving its last day when the phone is never opened again.
 */
export type Profile = {
  name: string; lang: Lang; goal: number; minutes: number; date: string; streak: number; streakEnds: string;
};

export type Position = { lat: number; lon: number };
/** A place from the map. `detail` tells it from others with the same name. */
export type Place = Position & { area: string; detail: string };

export const inIndia = ({ lat, lon }: Position) => lat >= 6 && lat <= 38 && lon >= 68 && lon <= 98;

export type NewGroup = Position & { name: string; activity: Activity; area: string; max: number; public: boolean };

/** "none" is someone who can see the group but hasn't asked to join. */
export type Status = "none" | "pending" | "member" | "blocked";

export type GroupCard = Omit<NewGroup, keyof Position> & {
  id: string;
  /** Only in the list of groups nearby. */
  km?: number;
  count: number;
  status: Status;
  /** New messages, or requests waiting for the admin. */
  news: boolean;
};

export type Person = { id: string; name: string };
export type Member = Person & { minutes: number; goal: number; admin: boolean; me: boolean };
/** Someone in at least one of the reader's groups. `groups` names the ones they share. */
export type Fellow = Person & { streak: number; groups: string[]; me: boolean };
/** Without a streak there is no place, so nobody is shown as last. */
export type Ranked = Fellow & { place?: number };
export type Report = { id: number; text: string; by: Person };

export type GroupDetails = GroupCard & {
  /** Only for members. */
  members?: Member[];
  /** Only for the admin. */
  admin?: { invite: string; requests: Person[]; blocked: Person[]; reports: Report[] };
};

export type Message = {
  id: number;
  by: Person;
  mine: boolean;
  /** Empty when it was deleted. */
  text: string;
  deleted: boolean;
  at: number;
  /** In the reader's language, if someone already needed it. */
  translation?: string;
  /** True if it may be in another language and isn't translated yet. */
  foreign: boolean;
};

export type GroupAction = "ask" | "leave" | "accept" | "decline" | "remove" | "block" | "unblock" | "handover" | "delete";

/** Why the server said no. Each has a sentence in messages/community.ts. */
export const PROBLEMS = ["full", "tooMany", "blocked", "gone", "handOverFirst", "dailyLimit", "invalid", "server"] as const;
export type Problem = (typeof PROBLEMS)[number];

/** Longest streak first. Equal streaks share a place, and the next one is skipped: 3rd, 3rd, 5th. */
export function rank(people: Fellow[]): Ranked[] {
  return people
    .toSorted((a, b) => b.streak - a.streak || a.name.localeCompare(b.name))
    .map((p) => (p.streak ? { ...p, place: 1 + people.filter((other) => other.streak > p.streak).length } : p));
}

const DEVANAGARI = /\p{Script=Devanagari}/u;
const SCRIPT: Record<Lang, RegExp> = {
  en: /\p{Script=Latin}/u, hi: DEVANAGARI, kn: /\p{Script=Kannada}/u, mr: DEVANAGARI, gu: /\p{Script=Gujarati}/u,
};

/** True if the reader may need a translation. Hindi typed in English letters counts, so the sender's language matters. */
export function isForeign(text: string, sender: Lang, reader: Lang): boolean {
  if (!/\p{L}/u.test(text)) return false; // only numbers or emoji
  const others = LANGS.filter((l) => SCRIPT[l] !== SCRIPT[reader] && SCRIPT[l].test(text));
  // Hindi and Marathi share a script, so there the sender's language decides.
  const mine = SCRIPT[reader].test(text) && (sender === reader || SCRIPT[sender] !== SCRIPT[reader]);
  // A few English words inside an Indian-language sentence are normal.
  if (reader !== "en" && mine && others.every((l) => l === "en")) return false;
  return !(mine && !others.length && (reader !== "en" || sender === "en"));
}
