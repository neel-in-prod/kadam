import { expect, test } from "vitest";
import { toPlaces } from "@/lib/server/places";

// Shaped like real answers from OpenStreetMap on 27 December 2026.
const found = (name: string, addresstype: string, address: Record<string, string>, lat = "12.93", lon = "77.58") => ({ name, addresstype, address, lat, lon });
const BENGALURU = { city: "ಬೆಂಗಳೂರು", county: "ಬೆಂಗಳೂರು ದಕ್ಷಿಣ", state: "ಕರ್ನಾಟಕ" };

test("names a place with its city, and drops repeats and whole states", () => {
  const places = toPlaces([
    found("ಕರ್ನಾಟಕ", "state", { state: "ಕರ್ನಾಟಕ" }),
    found("ಧಾರವಾಡ ಜಿಲ್ಲೆ", "state_district", { state: "ಕರ್ನಾಟಕ" }),
    found("ಜಯನಗರ", "railway", { ...BENGALURU, suburb: "ಬೈರಸಂದ್ರ" }),
    found("ಜಯನಗರ", "railway", { ...BENGALURU, suburb: "ಬೈರಸಂದ್ರ" }),
    found("ಬೆಂಗಳೂರು", "city", BENGALURU),
  ]);
  expect(places.map((p) => [p.area, p.detail])).toEqual([
    ["ಜಯನಗರ, ಬೆಂಗಳೂರು", "ಬೈರಸಂದ್ರ, ಕರ್ನಾಟಕ"],
    ["ಬೆಂಗಳೂರು", "ಬೆಂಗಳೂರು ದಕ್ಷಿಣ, ಕರ್ನಾಟಕ"],
  ]);
  expect(places[0]).toMatchObject({ lat: 12.93, lon: 77.58 });
});

test("a village without a city still gets a name, and places outside India are dropped", () => {
  expect(toPlaces([found("", "village", { village: "Hosahalli", county: "Mandya", state: "Karnataka" })])[0].area).toBe("Hosahalli");
  expect(toPlaces([found("London", "city", { city: "London" }, "51.5", "-0.1")])).toEqual([]);
});
