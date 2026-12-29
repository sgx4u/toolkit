import { readIntegerInRange } from "../utils/integer.util.js";
import { isDateRangeYear, nthWeekdayOfMonth } from "../utils/gregorian.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { GetNthWeekdayOfMonthArgumentsType } from "./get-nth-weekday-of-month.type.js";
import { dateFromInstant } from "../utils/date-input.util.js";
import { startOfExistingCivilDay } from "../utils/wall-time.util.js";

/**
 * Returns the start of the nth weekday in a month.
 *
 * `occurrence` `1` is the first and `-1` is the last. `5` is the fifth,
 * which does not exist in every month and then gives `undefined`. The
 * result is the start of that day in `timeZone`. A `year` that is not an
 * integer from -271821 to 275760, a month outside 1 through 12, an
 * `occurrence` that is not an integer from 1 through 5 or from -5 through
 * -1, or a time zone the runtime cannot use gives `undefined`. A day the
 * zone skipped whole, such as 2011-12-30 in `Pacific/Apia`, gives
 * `undefined`. The result is a new `Date`.
 *
 * @example
 * getNthWeekdayOfMonth({ year: 2026, month: 11, weekday: 4, occurrence: 4, timeZone: "UTC" })?.toISOString() // "2026-11-26T00:00:00.000Z"
 * getNthWeekdayOfMonth({ year: 2026, month: 2, weekday: 1, occurrence: -1, timeZone: "UTC" })?.toISOString() // "2026-02-23T00:00:00.000Z"
 * getNthWeekdayOfMonth({ year: 2026, month: 2, weekday: 1, occurrence: 5, timeZone: "UTC" }) // undefined
 * @see {@link getNextWeekday} Returns the start of the next matching weekday.
 * @see {@link getPreviousWeekday} Returns the start of the previous matching weekday.
 * @see {@link getWeekOfMonth} Returns the week of the month.
 * @see {@link getNthBusinessDayOfMonth} Returns the start of the nth business day of a month.
 */
export function getNthWeekdayOfMonth(
    getNthWeekdayOfMonthArguments: GetNthWeekdayOfMonthArgumentsType,
): Date | undefined {
    const {
        year,
        month,
        weekday,
        occurrence,
        timeZone: timeZoneOption,
    } = getNthWeekdayOfMonthArguments;
    const timeZone = resolveTimeZone({ timeZone: timeZoneOption });
    if (timeZone === undefined) return undefined;

    const monthNumber = readIntegerInRange({
        value: month,
        minimum: 1,
        maximum: 12,
    });
    const occurrenceNumber = readIntegerInRange({
        value: occurrence,
        minimum: -5,
        maximum: 5,
    });
    if (
        monthNumber === undefined ||
        occurrenceNumber === undefined ||
        occurrenceNumber === 0
    ) {
        return undefined;
    }

    if (!isDateRangeYear(year)) return undefined;

    const day = nthWeekdayOfMonth({
        year,
        month: monthNumber,
        weekday,
        occurrence: occurrenceNumber,
    });
    if (day === undefined) return undefined;

    const start = startOfExistingCivilDay({
        date: day,
        timeZone,
    });

    return start === undefined ? undefined : dateFromInstant(start);
}
