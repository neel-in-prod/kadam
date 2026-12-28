import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import type { Place } from "@/lib/community";
import type { Lang } from "@/lib/types";

/** A line of data/places.tsv.gz, biggest places first. `names` are in English, Hindi, Kannada, Marathi and Gujarati, empty if unknown. */
type Known = { names: string[]; words: string[]; sound: string; city: number; state: number; lat: number; lon: number };

const ORDER: Lang[] = ["en", "hi", "kn", "mr", "gu"];
let known: { places: Known[]; states: string[][] } | undefined;

/** Indian cities, towns and neighbourhoods from OpenStreetMap, made by scripts/places.py. */
function load() {
  if (known) return known;
  const [states, ...lines] = gunzipSync(readFileSync(join(process.cwd(), "data/places.tsv.gz"))).toString().trimEnd().split("\n");
  const places = lines.map((line): Known => {
    const [lat, lon, state, city, other, ...names] = line.split("\t");
    const all = [...names, ...other.split("|")].filter(Boolean).map(plain);
    return { names, words: all, sound: sound(all[0]), city: city ? Number(city) : -1, state: Number(state), lat: Number(lat), lon: Number(lon) };
  });
  return (known = { places, states: states.split("\t").map((s) => s.split("|")) });
}

/** Lower case, without accents, dots under letters or invisible joiners, which people leave out. */
const plain = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f\u093c\u0abc\u0cbc\u200b-\u200d]/g, "").normalize("NFC").toLowerCase().trim();

// The scripts of our languages share one order of letters, 128 apart.
const VOWELS: Record<number, string> = { 5: "a", 6: "a", 7: "i", 8: "i", 9: "u", 10: "u", 11: "ri", 13: "e", 14: "e", 15: "e", 16: "ai", 17: "o", 18: "o", 19: "o", 20: "au" };
const SIGNS: Record<number, string> = { 62: "a", 63: "i", 64: "i", 65: "u", 66: "u", 67: "ri", 69: "e", 70: "e", 71: "e", 72: "ai", 73: "o", 74: "o", 75: "o", 76: "au", 77: "" };
const CONSONANTS = "k kh g gh n ch chh j jh n t th d dh n t th d dh n n p ph b bh m y r r l l l v sh sh s h".split(" ");

/** "कोथरूड" as "kothrud", for places whose name we only have in English. */
export function inLatin(text: string): string {
  return [...text].map((letter) => {
    const code = letter.codePointAt(0)!;
    if (code < 0x900 || code > 0xcff) return letter;
    const at = code % 128;
    return at === 1 || at === 2 ? "n" : (VOWELS[at] ?? SIGNS[at] ?? CONSONANTS[at - 21] ?? "");
  }).join("");
}

/** How a name sounds, roughly. Without "a" after the first letter, which Indian scripts don't write, and spellings that vary. */
const sound = (name: string) => inLatin(name).replace(/ee/g, "i").replace(/oo/g, "u").replace(/w/g, "v").replace(/(.)\1+/g, "$1").replace(/(?<=.)a/g, "");

const starts = (name: string, typed: string) => name.startsWith(typed) || name.includes(` ${typed}`);

/** Places whose name, or a word of it, starts with these letters: in any language, then by sound. */
export function suggestPlaces(text: string, lang: Lang): Place[] {
  const { places, states } = load();
  const typed = plain(text);
  const heard = sound(typed);
  const passes = [
    (p: Known) => p.words.some((n) => n.startsWith(typed)),
    (p: Known) => p.words.some((n) => starts(n, typed)),
    (p: Known) => heard.length > 1 && p.sound.startsWith(heard),
  ];
  const name = (names: string[]) => names[ORDER.indexOf(lang)] || names[0];
  const found = new Map<string, Place>(); // by what it says, so nothing is listed twice
  for (const fits of passes) {
    for (const p of places) {
      if (found.size === 6) break;
      if (!fits(p)) continue;
      const place = show(p);
      const label = `${place.area} ${place.detail}`;
      if (!found.has(label)) found.set(label, place);
    }
  }
  return [...found.values()];

  function show(p: Known): Place {
    const own = name(p.names);
    const city = p.city >= 0 ? name(places[p.city].names) : "";
    const state = name(states[p.state]);
    return { area: city && !own.includes(city) ? `${own}, ${city}` : own, detail: state === own ? "" : state, lat: p.lat, lon: p.lon };
  }
}
