import { shiftDate } from "../utils/shift-date.util.js";
import type { AddDurationArgumentsType } from "./add-duration.type.js";

/**
 * Adds a duration to a date.
 *
 * Years and months move the wall clock together in one step and the day is
 * clamped to the end of the target month, then weeks and days are added to
 * that date. January 31 plus one month is February 28 or 29. `{ months: 1,
 * days: 1 }` from January 31 is March 1, while one `{ months: 2 }` from
 * January 31 is March 31. Hours and smaller units are elapsed time, so 24
 * hours and one day differ across a daylight-saving change. A skipped or
 * repeated wall time follows `disambiguation`. `"reject"` on a missing day
 * or on a gap or overlap gives `undefined`. A duration whose fields do not
 * share one sign, an unusable date, zone, or option, or a result outside
 * the range of `Date` also gives `undefined`. The input date is not
 * mutated, and the result is a new `Date`.
 *
 * @example
 * addDuration({ date: "2026-01-31T00:00:00Z", duration: { months: 1 }, timeZone: "UTC" })?.toISOString() // "2026-02-28T00:00:00.000Z"
 * addDuration({ date: "2024-03-09T14:00:00Z", duration: { days: 1 }, timeZone: "America/New_York" })?.toISOString() // "2024-03-10T13:00:00.000Z"
 * addDuration({ date: "2024-03-09T14:00:00Z", duration: { hours: 24 }, timeZone: "America/New_York" })?.toISOString() // "2024-03-10T14:00:00.000Z"
 * @see {@link subtractDuration} Subtracts a duration with the same options.
 * @see {@link differenceAsDuration} Breaks the distance between two instants into a duration.
 * @see {@link addDurations} Adds two durations field by field.
 * @see {@link getIntervalDuration} Returns the length of an interval as a duration.
 * @see {@link parseIsoDuration} Parses an ISO 8601 duration such as `P1Y2M3DT4H5M6.5S`.
 * @see {@link setDateParts} Returns a date with some wall-clock fields replaced.
 * @see {@link splitInterval} Splits an interval into consecutive pieces of `step`.
 * @see {@link getBillingPeriod} Returns the billing period that contains a date.
 */
export function addDuration(
    addDurationArguments: AddDurationArgumentsType,
): Date | undefined {
    return shiftDate({
        shiftArguments: addDurationArguments,
        direction: 1,
    });
}
