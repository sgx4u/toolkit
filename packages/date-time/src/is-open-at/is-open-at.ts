import { readDateInput } from "../utils/date-input.util.js";
import { createOpeningHours } from "../utils/opening-hours.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { IsOpenAtArgumentsType } from "./is-open-at.type.js";

/**
 * Reports whether a weekly schedule is open at a date.
 *
 * The end of a range is excluded. A range whose end is not after its start
 * continues past midnight. A closure removes that calendar day and the
 * overnight range that starts on it, so the range stops at midnight when
 * the next day is a closure. Weekday `4` is Thursday. A window is read on
 * the wall clock. A boundary that a clock change skips moves to the end of
 * the gap, so a window inside the gap is empty. A boundary in a repeated
 * hour is its earlier occurrence. A value that is not a real date, a
 * schedule that cannot be used, or an unusable zone returns `false`.
 *
 * @example
 * isOpenAt({
 *     date: "2026-11-26T12:00:00Z",
 *     schedule: { hours: { 4: [{ start: "09:00", end: "17:00" }] } },
 *     timeZone: "UTC",
 * }); // true
 * @example
 * isOpenAt({
 *     date: "2026-11-26T18:00:00Z",
 *     schedule: { hours: { 4: [{ start: "09:00", end: "17:00" }] } },
 *     timeZone: "UTC",
 * }); // false
 * @example
 * isOpenAt({
 *     date: "2026-11-26T17:00:00Z",
 *     schedule: { hours: { 4: [{ start: "09:00", end: "17:00" }] } },
 *     timeZone: "UTC",
 * }); // false
 * @see {@link getNextOpeningTime} Finds the next opening of the same schedule.
 * @see {@link getNextClosingTime} Finds the next closing of the same schedule.
 * @see {@link isWithinBusinessHours} Reports whether a business calendar is open.
 * @see {@link isTimeOfDayInRange} Reports whether a time falls in a daily range.
 * @see {@link formatOpeningHours} Writes the weekly schedule as text.
 * @see {@link findCommonWorkingHours} Finds when every participant is at work.
 */
export function isOpenAt(isOpenAtArguments: IsOpenAtArgumentsType): boolean {
    const { date, schedule, timeZone } = isOpenAtArguments;
    const zone = resolveTimeZone({ timeZone });
    if (zone === undefined) return false;

    const hours = createOpeningHours({
        schedule,
        timeZone: zone,
    });
    if (hours === undefined) return false;

    const instant = readDateInput({
        value: date,
        timeZone: zone,
    });
    if (instant === undefined) return false;

    return hours.isOpen({ epochMilliseconds: instant.getTime() });
}
