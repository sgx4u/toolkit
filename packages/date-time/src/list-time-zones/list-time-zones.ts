import { readZonesByCountry } from "../utils/iana-time-zone.util.js";

/**
 * Lists every zone name of the IANA country table, sorted.
 *
 * The names are those of `zone.tab` in the IANA Time Zone Database, release
 * 2026f, so the list is the same on every runtime. An older alias such as
 * `Asia/Calcutta`, and a zone of no country such as `UTC`, is not listed.
 * Every call returns a new array.
 *
 * @example
 * listTimeZones().includes("Asia/Kolkata"); // true
 * listTimeZones().includes("Asia/Calcutta"); // false
 * @see {@link normalizeTimeZone} Returns the current name of an older one.
 * @see {@link getTimeZonesOfCountry} Lists the zones of one country.
 * @see {@link getCountryOfTimeZone} Returns the country of a zone name.
 * @see {@link isValidTimeZone} Reports whether `timeZone` is a zone this runtime can use.
 */
export function listTimeZones(): string[] {
    return [...readZonesByCountry().values()].flat().sort();
}
