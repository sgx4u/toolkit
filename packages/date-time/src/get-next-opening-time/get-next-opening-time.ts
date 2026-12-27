import { dateFromInstant, readDateInput } from "../utils/date-input.util.js";
import { createOpeningHours } from "../utils/opening-hours.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { GetNextOpeningTimeArgumentsType } from "./get-next-opening-time.type.js";

/**
 * Returns the next time a weekly schedule opens.
 *
 * An instant that is already inside open hours is not returned, unless the
 * open stretch starts exactly there. Ranges that touch, such as 09:00–12:00
 * and 12:00–17:00, or a range that ends at midnight and one that starts at
 * midnight, are one open stretch. Weekday `4` is Thursday. The search
 * covers 400 days from the day of `date`, the same for
 * `getNextClosingTime`, and it returns `undefined` when the schedule never
 * opens, or is open all week. A range whose end is not after its start
 * continues past midnight, and stops at midnight when the next day is a
 * closure. A closure removes that calendar day. A window is read on the
 * wall clock. A boundary that a clock change skips moves to the end of the
 * gap, so a window inside the gap is empty. A boundary in a repeated hour
 * is its earlier occurrence. An opening outside the range of `Date`, a
 * `date` that is not real, a schedule that cannot be used, or an unusable
 * zone gives `undefined`. The input is not mutated.
 *
 * @returns A new `Date`, or `undefined` when the call has no usable answer.
 * @example
 * getNextOpeningTime({
 *     date: "2026-11-26T08:00:00Z",
 *     schedule: { hours: { 4: [{ start: "09:00", end: "17:00" }] } },
 *     timeZone: "UTC",
 * })?.toISOString(); // "2026-11-26T09:00:00.000Z"
 * @example
 * getNextOpeningTime({
 *     date: "2026-11-26T12:00:00Z",
 *     schedule: { hours: { 4: [{ start: "09:00", end: "17:00" }] } },
 *     timeZone: "UTC",
 * })?.toISOString(); // "2026-12-03T09:00:00.000Z"
 * @example
 * getNextOpeningTime({
 *     date: "2026-11-27T12:00:00Z",
 *     schedule: { hours: { 4: [{ start: "09:00", end: "17:00" }] } },
 *     timeZone: "UTC",
 * })?.toISOString(); // "2026-12-03T09:00:00.000Z"
 * @see {@link getNextClosingTime} Finds the next closing of the same schedule.
 * @see {@link isOpenAt} Reports whether the schedule is open at a date.
 * @see {@link getNextBusinessHoursStart} Finds the current or next business opening.
 * @see {@link formatOpeningHours} Writes the weekly schedule as text.
 * @see {@link findCommonWorkingHours} Finds when every participant is at work.
 */
export function getNextOpeningTime(
    getNextOpeningTimeArguments: GetNextOpeningTimeArgumentsType,
): Date | undefined {
    const { date, schedule, timeZone } = getNextOpeningTimeArguments;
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

    const opening = hours.nextOpening({
        epochMilliseconds: instant.getTime(),
    });

    return opening === undefined ? undefined : dateFromInstant(opening);
}
