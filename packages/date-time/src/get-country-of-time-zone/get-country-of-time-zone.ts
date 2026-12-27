import { readCountryByZone } from "../utils/iana-time-zone.util.js";

/**
 * Returns the ISO 3166-1 alpha-2 code of the country an IANA zone belongs to.
 *
 * An older name, such as `Asia/Calcutta` or `Iceland`, gives the country it
 * names. The name is matched as the database writes it, letter case
 * included. A zone of no country, such as `UTC`, `Etc/GMT+1` or `CET`, and
 * an unknown name give `undefined`. The names come from the IANA Time Zone
 * Database, release 2026f.
 *
 * @example
 * getCountryOfTimeZone("Asia/Kolkata"); // "IN"
 * getCountryOfTimeZone("Asia/Calcutta"); // "IN"
 * getCountryOfTimeZone("Europe/Amsterdam"); // "NL"
 * getCountryOfTimeZone("UTC"); // undefined
 * @see {@link listTimeZones} Lists every zone name of the IANA table.
 * @see {@link getTimeZonesOfCountry} Lists the zones of one country.
 * @see {@link isValidTimeZone} Reports whether `timeZone` is a zone this runtime can use.
 */
export function getCountryOfTimeZone(timeZone: string): string | undefined {
    return readCountryByZone().get(timeZone);
}
