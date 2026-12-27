import { readDateInput } from "../utils/date-input.util.js";
import {
    addBusinessMilliseconds,
    resolveBusinessCalendar,
} from "../utils/business.util.js";
import {
    clockMilliseconds,
    hasCalendarUnits,
    readDuration,
} from "../utils/duration.util.js";
import type { AddBusinessHoursArgumentsType } from "./add-business-hours.type.js";

/**
 * Adds working time, skipping nights, weekends, and holidays.
 *
 * Only clock units are accepted; a duration with a calendar unit gives
 * `undefined`. A start outside working hours begins at the next opening
 * when the duration is positive, or at the end of the previous opening when
 * it is negative. A zero duration returns the same instant, even when that
 * instant is closed. A window that continues past midnight stops at
 * midnight when the next day is closed. A window is read on the wall clock.
 * A boundary that a clock change skips moves to the end of the gap, so a
 * window inside the gap is empty. A boundary in a repeated hour is its
 * earlier occurrence. The move stops after 25000 working days, and
 * the day of the start is one of them when it is a working day. A bad
 * `date` or `duration`, a calendar that cannot be used, no working weekday,
 * a longer move, or a result outside the range of `Date` gives `undefined`.
 * The input is not mutated.
 *
 * @returns A new `Date`, or `undefined` when the call has no usable answer.
 * @example
 * addBusinessHours({
 *     date: "2026-11-26T16:00:00Z",
 *     duration: { hours: 2 },
 *     timeZone: "UTC",
 * })?.toISOString(); // "2026-11-27T10:00:00.000Z"
 * @see {@link addBusinessDays} Moves by whole business days.
 * @see {@link differenceInBusinessHours} Measures elapsed working time.
 * @see {@link getNextBusinessHoursStart} Finds the current or next opening.
 */
export function addBusinessHours(
    addBusinessHoursArguments: AddBusinessHoursArgumentsType,
): Date | undefined {
    const { date, duration, workingDays, businessHours, holidays, timeZone } =
        addBusinessHoursArguments;
    const calendar = resolveBusinessCalendar({
        requireWorkingDay: true,
        workingDays,
        businessHours,
        holidays,
        timeZone,
    });
    if (calendar === undefined) return undefined;

    const checked = readDuration(duration);
    if (checked === undefined || hasCalendarUnits(checked)) return undefined;

    const start = readDateInput({
        value: date,
        timeZone: calendar.timeZone,
    });
    if (start === undefined) return undefined;

    const result = addBusinessMilliseconds({
        epochMilliseconds: start.getTime(),
        milliseconds: clockMilliseconds(checked),
        calendar,
    });

    return result === undefined ? undefined : new Date(result);
}
