import { readZonesByCountry } from "../utils/iana-time-zone.util.js";

/**
 * Lists the IANA time zones of a country.
 *
 * `country` is an ISO 3166-1 alpha-2 code in either letter case. The zones
 * come in the order of `zone.tab` in the IANA Time Zone Database, release
 * 2026f, which groups them by geography, so the first one is not always the
 * zone most people live in. An unknown code gives an empty array. Every call
 * returns a new array.
 *
 * @example
 * getTimeZonesOfCountry("IN"); // ["Asia/Kolkata"]
 * getTimeZonesOfCountry("NZ"); // ["Pacific/Auckland", "Pacific/Chatham"]
 * getTimeZonesOfCountry("XX"); // []
 * @see {@link listTimeZones} Lists every zone name of the IANA table.
 * @see {@link getCountryOfTimeZone} Returns the country of a zone name.
 * @see {@link isValidTimeZone} Reports whether `timeZone` is a zone this runtime can use.
 */
export function getTimeZonesOfCountry(country: string): string[] {
    return [...(readZonesByCountry().get(country.toUpperCase()) ?? [])];
}
