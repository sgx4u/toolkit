import { readDateInput } from "../utils/date-input.util.js";
import {
    nextBusinessOpening,
    resolveBusinessCalendar,
} from "../utils/business.util.js";
import { isArgumentsObject } from "../utils/arguments.util.js";
import type { DateInputType } from "../types/date-input.type.js";
import type { GetNextBusinessHoursStartArgumentsType } from "./get-next-business-hours-start.type.js";

/**
 * Returns the date itself when it is inside working hours, otherwise the next
 * opening.
 *
 * The call takes the date itself or one arguments object. The default
 * window is 09:00–17:00 and the end is excluded, so 17:00 is already
 * closed. An instant inside the window is returned unchanged. Weekends and
 * holidays are skipped. A window that continues past midnight stops at
 * midnight when the next day is closed. A window is read on the wall clock.
 * A boundary that a clock change skips moves to the end of the gap, so a
 * window inside the gap is empty. A boundary in a repeated hour is its
 * earlier occurrence. A date that is not usable, a calendar that cannot be
 * used, no working weekday, or an opening outside the range of `Date` gives
 * `undefined`. The input is not mutated.
 *
 * @returns A new `Date`, or `undefined` when the call has no usable answer.
 * @example
 * getNextBusinessHoursStart({
 *     date: "2026-11-26T08:00:00Z",
 *     timeZone: "UTC",
 * })?.toISOString(); // "2026-11-26T09:00:00.000Z"
 * @example
 * getNextBusinessHoursStart({
 *     date: "2026-11-26T12:00:00Z",
 *     timeZone: "UTC",
 * })?.toISOString(); // "2026-11-26T12:00:00.000Z"
 * @example
 * getNextBusinessHoursStart({
 *     date: "2026-11-26T17:00:00Z",
 *     timeZone: "UTC",
 * })?.toISOString(); // "2026-11-27T09:00:00.000Z"
 * @see {@link isWithinBusinessHours} Reports whether an instant is inside an open window.
 * @see {@link getNextBusinessDay} Finds the next open day.
 * @see {@link getNextOpeningTime} Finds the next opening of a weekly schedule, skipping an instant that is already open.
 * @see {@link addBusinessHours} Adds working time, skipping nights, weekends, and holidays.
 */
export function getNextBusinessHoursStart(
    input: DateInputType | GetNextBusinessHoursStartArgumentsType,
): Date | undefined {
    const { date, workingDays, businessHours, holidays, timeZone } =
        isArgumentsObject(input) ? input : { date: input };
    const calendar = resolveBusinessCalendar({
        requireWorkingDay: true,
        workingDays,
        businessHours,
        holidays,
        timeZone,
    });
    if (calendar === undefined) return undefined;

    const instant = readDateInput({
        value: date,
        timeZone: calendar.timeZone,
    });
    if (instant === undefined) return undefined;

    const opening = nextBusinessOpening({
        epochMilliseconds: instant.getTime(),
        calendar,
    });

    return opening === undefined ? undefined : new Date(opening);
}
