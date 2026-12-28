import { inIndia, type Place } from "@/lib/community";
import type { Lang } from "@/lib/types";
import { query } from "./db";
import { Refused } from "./people";

// OpenStreetMap's free search. Its rules: https://operations.osmfoundation.org/policies/nominatim/
// One request a second for all of Kadam, no search while typing, credit on the screen, and a way to switch it off:
// MAPS_URL points to another server that works the same way, and "off" stops it.
const url = () => process.env.MAPS_URL || "https://nominatim.openstreetmap.org";
const APP = process.env.MAPS_APP_NAME || "community-groups-web-app/1.0";
const EVERY_MS = 1100;
const LONGEST_WAIT_MS = 5000;

type Found = { name: string; lat: string; lon: string; addresstype: string; address: Record<string, string> };

/** Takes the next free second, shared by all servers. */
async function takeTurn(): Promise<void> {
  const [{ wait }] = await query<{ wait: number }>(
    `insert into map_turn (id, free_at) values (1, now() + $1 * interval '1 millisecond')
     on conflict (id) do update set free_at = greatest(now(), map_turn.free_at) + $1 * interval '1 millisecond'
       where map_turn.free_at < now() + $2 * interval '1 millisecond'
     returning (extract(epoch from free_at - now()) * 1000 - $1)::float8 as wait`,
    [EVERY_MS, LONGEST_WAIT_MS],
  ).then((rows) => (rows.length ? rows : Promise.reject(new Refused("server", 503))));
  if (wait > 0) await new Promise((done) => setTimeout(done, wait));
}

async function ask<T>(path: string, params: Record<string, string>, lang: Lang): Promise<T> {
  if (url() === "off") throw new Refused("server", 503);
  await takeTurn();
  const response = await fetch(`${url()}/${path}?${new URLSearchParams({ ...params, format: "jsonv2", addressdetails: "1" })}`, {
    headers: { "User-Agent": APP, "Accept-Language": `${lang},en` },
    signal: AbortSignal.timeout(8000),
  }).catch(() => null);
  if (!response?.ok) throw new Refused("server", 502);
  return response.json();
}

/** "Jayanagar, Bengaluru", with the state apart, to tell places with the same name from each other. */
export function toPlace({ name, lat, lon, address: a }: Found): Place | null {
  const town = a.city ?? a.town ?? a.village ?? a.county ?? a.state_district;
  const first = name || a.suburb || a.village || town;
  const place = { lat: Number(lat), lon: Number(lon) };
  if (!first || !inIndia(place)) return null;
  const area = town && town !== first ? `${first}, ${town}` : first;
  const rest = [a.suburb ?? a.county, a.state].filter((part) => part && !area.includes(part));
  return { area, detail: rest.join(", "), ...place };
}

/** Too big to be 20 km from. */
const TOO_BIG = ["country", "state", "state_district", "county"];

export function toPlaces(found: Found[]): Place[] {
  const places = found.filter((f) => !TOO_BIG.includes(f.addresstype)).map(toPlace).filter((p) => p !== null);
  return places.filter((p, i) => places.findIndex((q) => q.area === p.area && q.detail === p.detail) === i).slice(0, 6);
}

/** Only searches are remembered, never where someone is. */
const remembered = new Map<string, Place[]>();

export async function searchPlaces(text: string, lang: Lang): Promise<Place[]> {
  const key = `${lang} ${text.toLowerCase()}`;
  const known = remembered.get(key);
  if (known) return known;
  const places = toPlaces(await ask<Found[]>("search", { q: text, countrycodes: "in", limit: "12" }, lang));
  if (remembered.size >= 500) remembered.delete(remembered.keys().next().value!);
  remembered.set(key, places);
  return places;
}

/** The neighbourhood or village around a position, with its own position instead of the person's. */
export async function placeAt(lat: number, lon: number, lang: Lang): Promise<Place[]> {
  const found = await ask<Found | { error: string }>("reverse", { lat: String(lat), lon: String(lon), zoom: "14" }, lang);
  const place = "error" in found ? null : toPlace(found);
  return place ? [place] : [];
}
