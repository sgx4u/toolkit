import { readDateInput } from "../utils/date-input.util.js";
import {
    adjacentBusinessDayStart,
    resolveBusinessCalendar,
} from "../utils/business.util.js";
import { isArgumentsObject } from "../utils/arguments.util.js";
import type { DateInputType } from "../types/date-input.type.js";
import type { GetNextBusinessDayArgumentsType } from "./get-next-business-day.type.js";

/**
 * Returns the start of the next business day.
 *
 * The call takes the date itself or one arguments object. The current day
 * is never returned, even when it is a business day. The default weekend is
 * Saturday and Sunday, so Friday moves to Monday. A holiday on the next
 * weekday is skipped, however long the run of holidays is. The result is
 * midnight of that day in `timeZone`. A date that is not usable, a calendar
 * that cannot be used, no working weekday, or a day outside the range of
 * `Date` gives `undefined`. The input is not mutated.
 *
 * @returns A new `Date` at the start of that day, or `undefined` when the call has no usable answer.
 * @example
 * getNextBusinessDay({
 *     date: "2026-11-26T15:00:00Z",
 *     timeZone: "UTC",
 * })?.toISOString(); // "2026-11-27T00:00:00.000Z"
 * @example
 * getNextBusinessDay({
 *     date: "2026-11-27T15:00:00Z",
 *     timeZone: "UTC",
 * })?.toISOString(); // "2026-11-30T00:00:00.000Z"
 * @example
 * getNextBusinessDay({
 *     date: "2026-11-26T15:00:00Z",
 *     timeZone: "UTC",
 *     holidays: ["2026-11-27"],
 * })?.toISOString(); // "2026-11-30T00:00:00.000Z"
 * @see {@link getPreviousBusinessDay} Finds the previous open day.
 * @see {@link isBusinessDay} Reports whether one calendar day is open.
 * @see {@link getNextBusinessHoursStart} Finds the current or next opening.
 * @see {@link addBusinessDays} Moves a date by a number of business days, keeping the time of day.
 * @see {@link listBusinessDaysInInterval} Lists the start of each business day that overlaps an interval.
 */
export function getNextBusinessDay(
    input: DateInputType | GetNextBusinessDayArgumentsType,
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

    const start = adjacentBusinessDayStart({
        epochMilliseconds: instant.getTime(),
        direction: 1,
        calendar,
    });

    return start === undefined ? undefined : new Date(start);
}
