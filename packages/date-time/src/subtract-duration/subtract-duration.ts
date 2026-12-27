import { shiftDate } from "../utils/shift-date.util.js";
import type { SubtractDurationArgumentsType } from "./subtract-duration.type.js";

/**
 * Subtracts a duration from a date.
 *
 * This is `addDuration` with every field negated. Years and months move the
 * wall clock, then weeks and days. March 31 minus one month is February 28 or
 * 29. Hours and smaller units are elapsed time, so one calendar day across
 * the 2024 spring-forward in `America/New_York` is 23 hours, while 24 hours
 * stays 24 hours. `"compatible"` moves a skipped result forward by the gap
 * and keeps the earlier instant of a repeated time. A date or duration that
 * is not usable, including a mixed sign, or `"reject"` on a missing day, gap,
 * or overlap, gives `undefined`. The input date is not mutated, and the
 * result is a new `Date`.
 *
 * @example
 * subtractDuration({ date: "2026-03-31T00:00:00Z", duration: { months: 1 }, timeZone: "UTC" })?.toISOString() // "2026-02-28T00:00:00.000Z"
 * subtractDuration({ date: "2024-03-10T13:00:00Z", duration: { days: 1 }, timeZone: "America/New_York" })?.toISOString() // "2024-03-09T14:00:00.000Z"
 * subtractDuration({ date: "2024-03-10T13:00:00Z", duration: { hours: 24 }, timeZone: "America/New_York" })?.toISOString() // "2024-03-09T13:00:00.000Z"
 * @see {@link addDuration} Adds a duration with the same options.
 * @see {@link negateDuration} Flips the sign of every duration field.
 * @see {@link subtractIntervals} Cuts one interval out of another.
 */
export function subtractDuration(
    subtractDurationArguments: SubtractDurationArgumentsType,
): Date | undefined {
    return shiftDate({
        shiftArguments: subtractDurationArguments,
        direction: -1,
    });
}
