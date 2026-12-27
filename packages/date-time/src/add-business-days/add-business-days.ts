import {
    addBusinessInstant,
    resolveBusinessCalendar,
} from "../utils/business.util.js";
import { readDateInput } from "../utils/date-input.util.js";
import { readInteger } from "../utils/integer.util.js";
import type { AddBusinessDaysArgumentsType } from "./add-business-days.type.js";

/**
 * Moves a date by a number of business days, keeping the time of day.
 *
 * Zero returns the same instant. A negative amount moves backward. A start
 * on a weekend or holiday does not count; the first step lands on the next
 * business day in that direction. Only the calendar day moves. The
 * wall-clock time of the start is applied on the final day, so a day with a
 * clock change in between does not shift the time for good. 02:30 stays
 * 02:30 after a New York spring-forward weekend. When the final day skips
 * that time, the result moves forward by the length of the gap, and when it
 * repeats that time, the result is the earlier one. A date-only `holidays`
 * entry is that day in `timeZone`. A day the zone skipped, such as
 * 2011-12-30 in `Pacific/Apia`, is closed. The count does not walk day by
 * day, so a huge amount and any run of closed days cost the same. A bad
 * `date`, a non-integer `amount`, a calendar that cannot be used, no
 * working weekday, or a result outside the range of `Date` gives
 * `undefined`. The input is not mutated.
 *
 * @returns A new `Date`, or `undefined` when the call has no usable answer.
 * @example
 * addBusinessDays({
 *     date: "2026-11-27T15:00:00Z",
 *     amount: 1,
 *     timeZone: "UTC",
 * })?.toISOString(); // "2026-11-30T15:00:00.000Z"
 * @example
 * addBusinessDays({
 *     date: "2026-11-28T15:00:00Z",
 *     amount: 1,
 *     timeZone: "UTC",
 * })?.toISOString(); // "2026-11-30T15:00:00.000Z"
 * @see {@link addBusinessHours} Adds working time inside open hours.
 * @see {@link getNextBusinessDay} Finds the next open day.
 * @see {@link differenceInBusinessDays} Counts business days between two dates.
 */
export function addBusinessDays(
    addBusinessDaysArguments: AddBusinessDaysArgumentsType,
): Date | undefined {
    const { date, amount, workingDays, businessHours, holidays, timeZone } =
        addBusinessDaysArguments;
    const calendar = resolveBusinessCalendar({
        requireWorkingDay: true,
        workingDays,
        businessHours,
        holidays,
        timeZone,
    });
    if (calendar === undefined) return undefined;

    const wholeAmount = readInteger(amount);
    if (wholeAmount === undefined) return undefined;

    const start = readDateInput({
        value: date,
        timeZone: calendar.timeZone,
    });
    if (start === undefined) return undefined;

    const result = addBusinessInstant({
        epochMilliseconds: start.getTime(),
        amount: wholeAmount,
        calendar,
    });

    return result === undefined ? undefined : new Date(result);
}
