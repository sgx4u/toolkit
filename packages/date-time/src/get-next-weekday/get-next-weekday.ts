import { stepToWeekday } from "../utils/week.util.js";
import type { GetNextWeekdayArgumentsType } from "./get-next-weekday.type.js";

/**
 * Returns the start of the next day that falls on `weekday`.
 *
 * `weekday` is an ISO number, Monday `1` through Sunday `7`. The current
 * day is skipped unless `includeCurrentDay` is `true`. The result is the
 * start of that day in `timeZone`. A date that is not a real date, a time
 * zone the runtime cannot use, or a result outside the range of `Date`
 * gives `undefined`. The input is not mutated, and the result is a new
 * `Date`.
 * A day the zone skipped whole, such as 2011-12-30 in `Pacific/Apia`,
 * never happened, so the search goes on to the same weekday a week later.
 *
 * @example
 * getNextWeekday({ date: "2026-11-26T15:00:00Z", weekday: 1, timeZone: "UTC" })?.toISOString() // "2026-11-30T00:00:00.000Z"
 * getNextWeekday({ date: "2026-11-26T15:00:00Z", weekday: 4, timeZone: "UTC" })?.toISOString() // "2026-12-03T00:00:00.000Z"
 * getNextWeekday({ date: "2026-11-26T15:00:00Z", weekday: 4, timeZone: "UTC", includeCurrentDay: true })?.toISOString() // "2026-11-26T00:00:00.000Z"
 * @see {@link getPreviousWeekday} Returns the start of the previous matching weekday.
 * @see {@link getNthWeekdayOfMonth} Returns the nth weekday of a month.
 * @see {@link isWeekend} Reports whether a date falls on a weekend.
 * @see {@link getWeekdayNames} Returns the 7 weekday names, starting on `weekStartsOn`.
 */
export function getNextWeekday(
    getNextWeekdayArguments: GetNextWeekdayArgumentsType,
): Date | undefined {
    return stepToWeekday({
        weekdayArguments: getNextWeekdayArguments,
        direction: 1,
    });
}
