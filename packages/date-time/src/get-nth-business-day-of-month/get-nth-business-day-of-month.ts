import { dateFromInstant, readDateInput } from "../utils/date-input.util.js";
import {
    isBusinessInstant,
    resolveBusinessCalendar,
} from "../utils/business.util.js";
import { readInteger } from "../utils/integer.util.js";
import { daysInGregorianMonth } from "../utils/gregorian.util.js";
import { readDateParts } from "../utils/time-zone.util.js";
import { startOfExistingCivilDay } from "../utils/wall-time.util.js";
import type { GetNthBusinessDayOfMonthArgumentsType } from "./get-nth-business-day-of-month.type.js";

/**
 * Returns the start of the nth business day of the month a date falls in.
 *
 * `occurrence` `1` is the first business day and `-1` is the last. The
 * result is the start of that day in `timeZone`. Weekend days and holidays
 * follow the same options as the other business-day functions. A day the
 * zone skipped whole, such as 2011-12-30 in `Pacific/Apia`, is not a
 * business day, so it is not counted. A month with fewer business days than
 * `occurrence`, an `occurrence` of `0` or one that is not an integer, a
 * date that is not usable, or a calendar that cannot be used gives
 * `undefined`. The result is a new `Date`.
 *
 * @example
 * getNthBusinessDayOfMonth({
 *     date: "2026-11-26T12:00:00Z",
 *     occurrence: 1,
 *     timeZone: "UTC",
 * })?.toISOString() // "2026-11-02T00:00:00.000Z"
 * getNthBusinessDayOfMonth({
 *     date: "2026-11-26T12:00:00Z",
 *     occurrence: -1,
 *     timeZone: "UTC",
 * })?.toISOString() // "2026-11-30T00:00:00.000Z"
 * @see {@link getNthWeekdayOfMonth} Returns the start of the nth weekday in a month.
 * @see {@link isBusinessDay} Reports whether a date falls on a business day.
 * @see {@link listBusinessDaysInInterval} Lists the start of each business day that overlaps an interval.
 */
export function getNthBusinessDayOfMonth(
    getNthBusinessDayOfMonthArguments: GetNthBusinessDayOfMonthArgumentsType,
): Date | undefined {
    const { date, occurrence, workingDays, businessHours, holidays, timeZone } =
        getNthBusinessDayOfMonthArguments;
    const calendar = resolveBusinessCalendar({
        workingDays,
        businessHours,
        holidays,
        timeZone,
    });
    if (calendar === undefined) return undefined;

    const occurrenceNumber = readInteger(occurrence);
    if (occurrenceNumber === undefined || occurrenceNumber === 0) {
        return undefined;
    }

    const instant = readDateInput({
        value: date,
        timeZone: calendar.timeZone,
    });
    if (instant === undefined) return undefined;

    const parts = readDateParts({
        epochMilliseconds: instant.getTime(),
        timeZone: calendar.timeZone,
    });
    const length = daysInGregorianMonth(parts);
    const starts: number[] = [];
    for (let day = 1; day <= length; day += 1) {
        const start = startOfExistingCivilDay({
            date: { ...parts, day },
            timeZone: calendar.timeZone,
        });
        if (start === undefined) continue;
        if (isBusinessInstant({ epochMilliseconds: start, calendar })) {
            starts.push(start);
        }
    }

    const chosen =
        starts[
            occurrenceNumber > 0
                ? occurrenceNumber - 1
                : starts.length + occurrenceNumber
        ];

    return chosen === undefined ? undefined : dateFromInstant(chosen);
}
