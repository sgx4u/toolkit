import { defaultWorkingDays } from "../utils/business.util.js";
import type { CalendarDateType } from "../types/time.type.js";
import { weekendDaysOf } from "../utils/business-config.util.js";
import {
    isDateRangeYear,
    isRealGregorianDay,
} from "../utils/gregorian.util.js";
import { observeDate } from "../utils/holiday.util.js";
import type { GetObservedDateArgumentsType } from "./get-observed-date.type.js";

/**
 * Returns the substitute day when a holiday falls on a weekend.
 *
 * `"nearest-weekday"` moves to the nearest open day. Saturday goes to Friday
 * and Sunday to Monday when those are open days. A tie keeps that direction.
 * `"next-weekday"` moves forward to the next day that is not a weekend.
 * `"next-monday"` moves a holiday on a closed day to the following Monday,
 * even when `workingDays` closes Monday. `"sunday-to-monday"` moves a Sunday
 * holiday to Monday and leaves a Saturday holiday on Saturday. `"none"`
 * returns the date. The result is a new object, never the `date` passed in. A
 * year outside the `Date` range, from -271821 to 275760, returns `undefined`.
 * A `date` that does not exist also gives `undefined`. With every weekday
 * closed, `"next-weekday"` gives `undefined` and `"nearest-weekday"` moves a
 * Sunday to Monday and any other day back by one.
 *
 * @example
 * getObservedDate({
 *     date: { year: 2020, month: 7, day: 4 },
 *     policy: "nearest-weekday",
 * }); // { year: 2020, month: 7, day: 3 }
 * @example
 * getObservedDate({
 *     date: { year: 2020, month: 7, day: 4 },
 *     policy: "next-monday",
 * }); // { year: 2020, month: 7, day: 6 }
 * @example
 * getObservedDate({ date: { year: 2020, month: 7, day: 4 }, policy: "none" }); // { year: 2020, month: 7, day: 4 }
 * @example
 * getObservedDate({
 *     date: { year: 2020, month: 7, day: 4 },
 *     policy: "next-weekday",
 * }); // { year: 2020, month: 7, day: 6 }
 * @see {@link getHoliday} Finds a holiday from rules, including its observed day.
 * @see {@link getHolidaysInYear} Expands holiday rules for one year.
 * @see {@link getEasterSunday} Finds Easter Sunday of a year.
 */
export function getObservedDate(
    getObservedDateArguments: GetObservedDateArgumentsType,
): CalendarDateType | undefined {
    const {
        date,
        policy,
        workingDays = defaultWorkingDays,
    } = getObservedDateArguments;
    if (
        !Number.isInteger(date.year) ||
        !Number.isInteger(date.month) ||
        !Number.isInteger(date.day) ||
        !isRealGregorianDay(date)
    ) {
        return undefined;
    }

    const weekendDays = weekendDaysOf(workingDays);
    if (policy === "next-weekday" && weekendDays.length === 7) {
        return undefined;
    }

    if (!isDateRangeYear(date.year)) return undefined;

    const observed = observeDate({
        date,
        policy,
        weekendDays,
    });

    // A copy, so the result is never the caller's own object.
    return { year: observed.year, month: observed.month, day: observed.day };
}
