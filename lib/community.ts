import type { Activity, Lang } from "./types";

// Shared by the phone and the server.
export const MAX_GROUPS = 5; // that one person can be in or waiting for
export const MIN_MEMBERS = 2;
export const MAX_MEMBERS = 50;
export const NAME_LENGTH = 40;
export const MESSAGE_LENGTH = 500;
/** Messages loaded at a time. Only the newest page is translated without asking. */
export const PAGE = 30;

/** What the group sees about someone, sent from their phone. `date` stops yesterday's minutes counting as today's. */
export type Profile = { name: string; lang: Lang; goal: number; minutes: number; date: string };

export type NewGroup = { name: string; activity: Activity; area: string; max: number; public: boolean };

/** "none" is someone who can see the group but hasn't asked to join. */
export type Status = "none" | "pending" | "member" | "blocked";

export type GroupCard = NewGroup & {
  id: string;
  count: number;
  status: Status;
  /** New messages, or requests waiting for the admin. */
  news: boolean;
};

export type Person = { id: string; name: string };
export type Member = Person & { minutes: number; goal: number; admin: boolean; me: boolean };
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

/** True if the reader may need a translation. Hindi typed in English letters counts, so the sender's language matters. */
export function isForeign(text: string, sender: Lang, reader: Lang): boolean {
  if (!/\p{L}/u.test(text)) return false; // only numbers or emoji
  const has = { hi: /\p{Script=Devanagari}/u.test(text), kn: /\p{Script=Kannada}/u.test(text), en: /\p{Script=Latin}/u.test(text) };
  const others = (["en", "hi", "kn"] as const).filter((l) => l !== reader && has[l]);
  // A few English words inside a Hindi or Kannada sentence are normal.
  if (reader !== "en" && has[reader] && others.every((l) => l === "en")) return false;
  return !(has[reader] && !others.length && (reader !== "en" || sender === "en"));
}
