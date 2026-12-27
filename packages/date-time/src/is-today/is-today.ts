import { isArgumentsObject } from "../utils/arguments.util.js";
import { daysFromToday } from "../utils/days-from-today.util.js";
import type { DateInputType } from "../types/date-input.type.js";
import type { IsTodayArgumentsType } from "./is-today.type.js";

/**
 * Reports whether a date falls on today's calendar day in a time zone.
 *
 * The call takes the date itself or one arguments object; an argument that
 * is an object other than a `Date` is the arguments object. The calendar
 * day is the day in `timeZone`. The same two instants can be the same UTC
 * day and different local days. `now` defaults to the current time. A
 * value that is not a real date, or an unusable `timeZone`, returns
 * `false`. The inputs are not mutated.
 *
 * @example
 * isToday({ date: "2026-11-26T23:00:00Z", now: "2026-11-26T01:00:00Z", timeZone: "UTC" }) // true
 * isToday({ date: "2026-11-26T12:00:00Z", now: "2026-11-26T20:00:00Z", timeZone: "UTC" }) // true
 * isToday({ date: "2026-11-26T12:00:00Z", now: "2026-11-26T20:00:00Z", timeZone: "Asia/Kolkata" }) // false
 * @see {@link isTomorrow} Reports whether a date falls on the next calendar day.
 * @see {@link isYesterday} Reports whether a date falls on the previous calendar day.
 * @see {@link isSameUnit} Reports whether two dates fall in the same unit.
 * @see {@link getRelativeDateGroup} Names the group a list puts a date under.
 */
export function isToday(input: DateInputType | IsTodayArgumentsType): boolean {
    return (
        daysFromToday(isArgumentsObject(input) ? input : { date: input }) === 0
    );
}
