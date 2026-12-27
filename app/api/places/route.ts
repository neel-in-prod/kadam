import { readPosition } from "@/lib/server/groups";
import { body, cleanText, handle, Refused } from "@/lib/server/people";
import { placeAt, searchPlaces } from "@/lib/server/places";
import type { Lang } from "@/lib/types";

/** Finds places by name, or the one around a position. POST, so neither ends up in a log of addresses. */
export const POST = (request: Request) =>
  handle(async () => {
    const data = await body(request);
    if (!["en", "hi", "kn"].includes(data.lang as string)) throw new Refused("invalid", 400);
    const lang = data.lang as Lang;
    if (data.text === undefined) {
      const { lat, lon } = readPosition(data);
      return placeAt(lat, lon, lang);
    }
    const text = cleanText(data.text, 80);
    if (!text) throw new Refused("invalid", 400);
    return searchPlaces(text, lang);
  });
