import {
    timeZoneAliasesByCountryText,
    timeZonesByCountryText,
} from "../data/iana-time-zones.data.js";

let zonesByCountry: ReadonlyMap<string, readonly string[]> | undefined;
let currentZones: ReadonlyMap<string, string> | undefined;
let countryByZone: ReadonlyMap<string, string> | undefined;

/** The zones of each country, built on the first call and then kept. */
export function readZonesByCountry(): ReadonlyMap<string, readonly string[]> {
    zonesByCountry ??= parseCountryLines(timeZonesByCountryText);

    return zonesByCountry;
}

/** The country of each zone name and alias, built on the first call and then kept. */
export function readCountryByZone(): ReadonlyMap<string, string> {
    if (countryByZone !== undefined) return countryByZone;

    const countries = new Map<string, string>();
    for (const table of [
        parseCountryLines(timeZoneAliasesByCountryText),
        readZonesByCountry(),
    ]) {
        for (const [country, zones] of table) {
            for (const zone of zones) {
                countries.set(zone.split("=")[0] as string, country);
            }
        }
    }

    countryByZone = countries;

    return countries;
}

/** The names of UTC itself, in lower case. */
const utcNames =
    "utc uct universal zulu gmt gmt0 gmt+0 gmt-0 greenwich etc/utc etc/uct etc/universal etc/zulu etc/gmt etc/gmt0 etc/gmt+0 etc/gmt-0 etc/greenwich";

/**
 * The current name of each zone name and alias, by its lower-case form, built
 * on the first call and then kept.
 */
export function readCurrentTimeZones(): ReadonlyMap<string, string> {
    if (currentZones !== undefined) return currentZones;

    const names = new Map(utcNames.split(" ").map((name) => [name, "UTC"]));
    const zones = readZonesByCountry();
    for (const [country, aliases] of parseCountryLines(
        timeZoneAliasesByCountryText,
    )) {
        for (const entry of aliases) {
            const [alias, current = zones.get(country)?.[0]] = entry.split("=");
            names.set((alias as string).toLowerCase(), current as string);
        }
    }
    for (const zone of [...zones.values()].flat()) {
        names.set(zone.toLowerCase(), zone);
    }

    currentZones = names;

    return names;
}

/** Reads `CC:zone,zone` lines into a map. */
function parseCountryLines(text: string): Map<string, readonly string[]> {
    return new Map(
        text
            .split("\n")
            .map((line) => [line.slice(0, 2), line.slice(3).split(",")]),
    );
}
