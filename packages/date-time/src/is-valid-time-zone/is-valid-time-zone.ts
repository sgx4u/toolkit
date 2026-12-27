import { isAcceptedTimeZone } from "../utils/time-zone.util.js";

/**
 * Reports whether `timeZone` is a zone this runtime can use.
 *
 * An IANA name is accepted when `Intl` accepts it. A fixed offset
 * `±HH:mm`, `±HHmm`, or `±HH` is accepted from its text, with hours
 * `00`–`23` and minutes `00`–`59`. Anything else, including a non-string,
 * an empty string, `+5:30`, `+24:00` and `+00:60`, returns `false`.
 *
 * @example
 * isValidTimeZone("Asia/Kolkata"); // true
 * isValidTimeZone("+05:30"); // true
 * isValidTimeZone("Mars/Olympus"); // false
 * isValidTimeZone(330); // false
 * @see {@link normalizeTimeZone} Returns the current name of an older one.
 * @see {@link getUtcOffset} Returns the offset of a zone at an instant.
 * @see {@link isValidDate} Reports whether `value` is a real date.
 * @see {@link listTimeZones} Lists every zone name in the IANA tables.
 * @see {@link getTimeZonesOfCountry} Lists the zones of one country.
 * @see {@link getCountryOfTimeZone} Returns the country of a zone name.
 * @see {@link getTimeZoneOfWindowsName} Turns a Windows zone name into an IANA one.
 */
export function isValidTimeZone(timeZone: unknown): boolean {
    return isAcceptedTimeZone(timeZone);
}
