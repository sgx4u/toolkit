import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";
import { dateFromInstant } from "../utils/date-input.util.js";

/**
 * Returns a date from an astronomical Julian Date.
 *
 * The result is rounded to the nearest millisecond, which is the
 * precision `Date` can store. A non-finite `julianDate`, or a value
 * outside the range `Date` can store, gives `undefined`. A date
 * converted with `toJulianDate` and back stays on the same millisecond
 * for civil years 0 through 9999, where a Julian Date has
 * sub-millisecond resolution.
 *
 * @example
 * fromJulianDate(2440587.5)?.toISOString(); // "1970-01-01T00:00:00.000Z"
 * @see {@link toJulianDate} Writes the Julian Date of an instant.
 */
export function fromJulianDate(julianDate: number): Date | undefined {
    // A direct `(julianDate - epoch) * 86400000` can land a fraction of a
    // millisecond off, or on a .5 tie for large dates. Date would then
    // truncate that error into a 1 ms drift. Split the day and the
    // fraction first, then round, so the product stays exact.
    const daysFromUnixEpoch = julianDate - 2_440_587.5;
    const wholeDays = Math.floor(daysFromUnixEpoch);
    const milliseconds =
        wholeDays * MILLISECONDS_PER_DAY +
        Math.round((daysFromUnixEpoch - wholeDays) * MILLISECONDS_PER_DAY);

    return dateFromInstant(milliseconds);
}
