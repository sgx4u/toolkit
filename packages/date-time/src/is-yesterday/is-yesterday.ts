import { isArgumentsObject } from "../utils/arguments.util.js";
import { daysFromToday } from "../utils/days-from-today.util.js";
import type { DateInputType } from "../types/date-input.type.js";
import type { IsYesterdayArgumentsType } from "./is-yesterday.type.js";

/**
 * Reports whether a date falls on the calendar day before today.
 *
 * The call takes the date itself or one arguments object; an argument that
 * is an object other than a `Date` is the arguments object. Yesterday is
 * the previous calendar day in `timeZone`, not a 24-hour offset. 20:00
 * UTC on 26 November is already 27 November in Asia/Kolkata, so noon UTC
 * that day is yesterday there. `now` defaults to the current time. A
 * value that is not a real date, or an unusable `timeZone`, returns
 * `false`. The inputs are not mutated.
 *
 * @example
 * isYesterday({ date: "2026-11-25T00:00:00Z", now: "2026-11-26T00:00:00Z", timeZone: "UTC" }) // true
 * isYesterday({ date: "2026-11-26T12:00:00Z", now: "2026-11-26T20:00:00Z", timeZone: "Asia/Kolkata" }) // true
 * isYesterday({ date: "2026-11-26T20:00:00Z", now: "2026-11-26T20:00:00Z", timeZone: "UTC" }) // false
 * @see {@link isToday} Reports whether a date falls on today's calendar day.
 * @see {@link isTomorrow} Reports whether a date falls on the next calendar day.
 * @see {@link isWithinLast} Reports whether a date is between now minus a duration and now.
 * @see {@link getRelativeDateGroup} Names the group a list puts a date under.
 */
export function isYesterday(
    input: DateInputType | IsYesterdayArgumentsType,
): boolean {
    return (
        daysFromToday(isArgumentsObject(input) ? input : { date: input }) === -1
    );
}
