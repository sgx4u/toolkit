import { readDateInput } from "../utils/date-input.util.js";
import {
    isBusinessInstant,
    resolveBusinessCalendar,
} from "../utils/business.util.js";
import { isArgumentsObject } from "../utils/arguments.util.js";
import type { DateInputType } from "../types/date-input.type.js";
import type { IsBusinessDayArgumentsType } from "./is-business-day.type.js";

/**
 * Reports whether a date falls on a business day.
 *
 * The call takes the date itself or one arguments object. A business day is
 * a day whose ISO weekday is in `workingDays` and that `holidays` does not
 * match. The default working week is Monday through Friday. `businessHours`
 * does not affect this check. A day the zone skipped, such as 2011-12-30 in
 * `Pacific/Apia`, is not a business day. With an empty `workingDays`, every
 * day is closed and the result is `false`. A value that is not a real date,
 * a calendar that cannot be used, or an unusable zone returns `false`.
 *
 * @example
 * isBusinessDay({ date: "2026-11-26T00:00:00Z", timeZone: "UTC" }); // true
 * @example
 * isBusinessDay({ date: "2026-11-28T00:00:00Z", timeZone: "UTC" }); // false
 * @example
 * isBusinessDay({
 *     date: "2026-11-26T00:00:00Z",
 *     timeZone: "UTC",
 *     holidays: ["2026-11-26"],
 * }); // false
 * @see {@link isWeekend} Reports whether a date falls on a weekend day.
 * @see {@link isWithinBusinessHours} Reports whether an instant is inside an open window.
 * @see {@link isHoliday} Reports whether a date is one of a given holiday list.
 * @see {@link differenceInBusinessDays} Counts business days in `[earlier, later)` by calendar day.
 * @see {@link getNextBusinessDay} Returns the start of the next business day.
 * @see {@link getPreviousBusinessDay} Returns the start of the previous business day.
 * @see {@link listBusinessDaysInInterval} Lists the start of each business day that overlaps an interval.
 * @see {@link getNthBusinessDayOfMonth} Returns the start of the nth business day of a month.
 */
export function isBusinessDay(
    input: DateInputType | IsBusinessDayArgumentsType,
): boolean {
    const { date, workingDays, businessHours, holidays, timeZone } =
        isArgumentsObject(input) ? input : { date: input };
    const calendar = resolveBusinessCalendar({
        workingDays,
        businessHours,
        holidays,
        timeZone,
    });
    if (calendar === undefined) return false;

    const instant = readDateInput({
        value: date,
        timeZone: calendar.timeZone,
    });
    if (instant === undefined) return false;

    return isBusinessInstant({
        epochMilliseconds: instant.getTime(),
        calendar,
    });
}
