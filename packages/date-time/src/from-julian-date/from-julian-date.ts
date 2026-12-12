import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";
import { dateFromInstant } from "../utils/date-input.util.js";

/**
 * Returns a date from an astronomical Julian Date.
 *
 * The result is rounded to the nearest millisecond, which is the precision
 * `Date` can store.
 *
 * @returns A new `Date`, or `undefined` when the value is not usable.
 * @example
 * fromJulianDate(2440587.5)?.toISOString(); // "1970-01-01T00:00:00.000Z"
 */
export function fromJulianDate(julianDate: number): Date | undefined {
    if (typeof julianDate !== "number" || !Number.isFinite(julianDate)) {
        return undefined;
    }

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
