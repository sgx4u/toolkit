import { dateFromInstant, readDateInput } from "../utils/date-input.util.js";
import { createOpeningHours } from "../utils/opening-hours.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { GetNextClosingTimeArgumentsType } from "./get-next-closing-time.type.js";

/**
 * Returns the next time a weekly schedule closes.
 *
 * Weekday keys are ISO numbers, so `4` is Thursday. When the instant is
 * open, the result is the end of the current open stretch. When it is
 * closed, the result is the end of the next open stretch. Ranges that touch
 * are one stretch, so a schedule open all week has no closing. The search
 * stops after 400 days and returns `undefined` when the schedule does not
 * close. A range whose end is not after its start continues past midnight,
 * and stops at midnight when the next day is a closure. A window is read on
 * the wall clock. A boundary that a clock change skips moves to the end of
 * the gap, so a window inside the gap is empty. A boundary in a repeated
 * hour is its earlier occurrence. A closing outside the range of `Date`, a
 * `date` that is not real, a schedule that cannot be used, or an unusable
 * zone gives `undefined`. The input is not mutated.
 *
 * @returns A new `Date`, or `undefined` when the call has no usable answer.
 * @example
 * getNextClosingTime({
 *     date: "2026-11-26T12:00:00Z",
 *     schedule: { hours: { 4: [{ start: "09:00", end: "17:00" }] } },
 *     timeZone: "UTC",
 * })?.toISOString(); // "2026-11-26T17:00:00.000Z"
 * @example
 * getNextClosingTime({
 *     date: "2026-11-26T08:00:00Z",
 *     schedule: { hours: { 4: [{ start: "09:00", end: "17:00" }] } },
 *     timeZone: "UTC",
 * })?.toISOString(); // "2026-11-26T17:00:00.000Z"
 * @example
 * getNextClosingTime({
 *     date: "2026-11-26T18:00:00Z",
 *     schedule: { hours: { 4: [{ start: "09:00", end: "17:00" }] } },
 *     timeZone: "UTC",
 * })?.toISOString(); // "2026-12-03T17:00:00.000Z"
 * @see {@link getNextOpeningTime} Finds the next opening of the same schedule.
 * @see {@link isOpenAt} Reports whether the schedule is open at a date.
 */
export function getNextClosingTime(
    getNextClosingTimeArguments: GetNextClosingTimeArgumentsType,
): Date | undefined {
    const { date, schedule, timeZone } = getNextClosingTimeArguments;
    const zone = resolveTimeZone({ timeZone });
    if (zone === undefined) return undefined;

    const hours = createOpeningHours({
        schedule,
        timeZone: zone,
    });
    if (hours === undefined) return undefined;

    const instant = readDateInput({
        value: date,
        timeZone: zone,
    });
    if (instant === undefined) return undefined;

    const closing = hours.nextClosing({
        epochMilliseconds: instant.getTime(),
    });

    return closing === undefined ? undefined : dateFromInstant(closing);
}
