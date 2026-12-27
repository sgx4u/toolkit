import { readDateInput } from "../utils/date-input.util.js";
import {
    isInsideWorkingHours,
    resolveBusinessCalendar,
} from "../utils/business.util.js";
import { isArgumentsObject } from "../utils/arguments.util.js";
import type { DateInputType } from "../types/date-input.type.js";
import type { IsWithinBusinessHoursArgumentsType } from "./is-within-business-hours.type.js";

/**
 * Reports whether a date is inside working hours on a business day.
 *
 * The call takes the date itself or one arguments object. The default
 * window is 09:00–17:00. The start is included and the end is excluded.
 * Weekends and holidays are closed even during those clock hours. A window
 * that continues past midnight stops at midnight when the next day is
 * closed, so a Friday night window is closed on Saturday morning. With an
 * empty `workingDays`, every day is closed and the result is `false`. A
 * window is read on the wall clock. A boundary that a clock change skips
 * moves to the end of the gap, so a window inside the gap is empty. A
 * boundary in a repeated hour is its earlier occurrence. A value that is
 * not a real date, a calendar that cannot be used, or an unusable zone
 * returns `false`.
 *
 * @example
 * isWithinBusinessHours({ date: "2026-11-26T12:00:00Z", timeZone: "UTC" }); // true
 * @example
 * isWithinBusinessHours({ date: "2026-11-26T09:00:00Z", timeZone: "UTC" }); // true
 * @example
 * isWithinBusinessHours({ date: "2026-11-26T17:00:00Z", timeZone: "UTC" }); // false
 * @example
 * isWithinBusinessHours({ date: "2026-11-28T12:00:00Z", timeZone: "UTC" }); // false
 * @see {@link isBusinessDay} Reports whether a date falls on a business day.
 * @see {@link getNextBusinessHoursStart} Finds the current or next opening.
 * @see {@link isOpenAt} Reports whether a weekly schedule is open.
 * @see {@link differenceInBusinessHours} Returns the working hours between two dates.
 * @see {@link isTimeOfDayInRange} Reports whether a time falls in a daily range.
 * @see {@link findCommonWorkingHours} Finds when every participant is at work.
 */
export function isWithinBusinessHours(
    input: DateInputType | IsWithinBusinessHoursArgumentsType,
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

    return isInsideWorkingHours({
        epochMilliseconds: instant.getTime(),
        calendar,
    });
}
