import { getDateParts } from "../get-date-parts/get-date-parts.js";
import type { DateInputType } from "../types/date-input.type.js";
import type { GetQuarterArgumentsType } from "./get-quarter.type.js";

/**
 * Returns the calendar quarter, from 1 through 4.
 *
 * The call takes the date itself or one arguments object. January through
 * March are quarter 1, April through June are quarter 2, July through
 * September are quarter 3, and October through December are quarter 4. The
 * month is read in `timeZone`, so an instant near midnight can fall in a
 * different quarter in another zone. A date that is not a real date, or a
 * time zone the runtime cannot use, gives `undefined`. The input is not
 * mutated.
 *
 * @returns `1`, `2`, `3`, or `4`, or `undefined` when `date` is not usable.
 * @example
 * getQuarter({ date: "2026-01-15T00:00:00Z", timeZone: "UTC" }) // 1
 * getQuarter({ date: "2026-04-01T00:00:00Z", timeZone: "UTC" }) // 2
 * getQuarter({ date: "2026-11-26T00:00:00Z", timeZone: "UTC" }) // 4
 * @see {@link getFiscalQuarter} Returns the quarter inside a fiscal year.
 * @see {@link getDayOfYear} Returns the day of the year.
 * @see {@link getSeason} Returns the season of a date.
 * @see {@link getFiscalYear} Returns the fiscal year label for a date.
 * @see {@link getMonthNames} Returns the 12 month names, January first.
 */
export function getQuarter(
    input: DateInputType | GetQuarterArgumentsType,
): 1 | 2 | 3 | 4 | undefined {
    const parts = getDateParts(input);
    if (parts === undefined) return undefined;

    return (Math.floor((parts.month - 1) / 3) + 1) as 1 | 2 | 3 | 4;
}
