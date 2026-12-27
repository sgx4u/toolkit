import type { DateInputType } from "../types/date-input.type.js";
import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";
import { readDateInput } from "../utils/date-input.util.js";

/**
 * Returns the astronomical Julian Date of an instant.
 *
 * The conversion is `unixMilliseconds / 86400000 + 2440587.5`. Noon UTC
 * is a whole Julian Date, and midnight UTC ends in `.5`. A date that is
 * not a real date gives `undefined`.
 * A date-only string is midnight in the system time zone.
 *
 * @example
 * toJulianDate(0); // 2440587.5
 * toJulianDate(86_400_000); // 2440588.5
 * toJulianDate("2000-01-01T12:00:00Z"); // 2451545
 * toJulianDate("2024-02-29T00:00:00Z"); // 2460369.5
 * @see {@link fromJulianDate} Returns a date from a Julian Date.
 */
export function toJulianDate(date: DateInputType): number | undefined {
    const resolved = readDateInput({ value: date });
    if (resolved === undefined) return undefined;

    return resolved.getTime() / MILLISECONDS_PER_DAY + 2_440_587.5;
}
