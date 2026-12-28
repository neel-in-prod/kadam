import { readPosition } from "@/lib/server/groups";
import { body, cleanText, handle, Refused } from "@/lib/server/people";
import { placeAt, searchPlaces } from "@/lib/server/places";
import { suggestPlaces } from "@/lib/server/suggest";
import { countVisit } from "@/lib/server/visits";
import { LANGS, type Lang } from "@/lib/types";

/** Finds places by name, or the one around a position. POST, so neither ends up in a log of addresses. */
export const POST = (request: Request) =>
  handle(async () => {
    const data = await body(request);
    if (!LANGS.includes(data.lang as Lang)) throw new Refused("invalid", 400);
    const lang = data.lang as Lang;
    if (data.text === undefined) {
      const { lat, lon } = readPosition(data);
      await countVisit(request, "places");
      return placeAt(lat, lon, lang);
    }
    const text = cleanText(data.text, 80);
    if (!text) throw new Refused("invalid", 400);
    if (data.typing === true) return suggestPlaces(text, lang); // our own list, so it costs nothing
    await countVisit(request, "places");
    return searchPlaces(text, lang);
  });
