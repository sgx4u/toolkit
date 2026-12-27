import { getDateParts } from "../get-date-parts/get-date-parts.js";
import { defaultWorkingDays } from "../utils/business.util.js";
import { isArgumentsObject } from "../utils/arguments.util.js";
import type { DateInputType } from "../types/date-input.type.js";
import type { IsWeekendArgumentsType } from "./is-weekend.type.js";

/**
 * Reports whether a date falls on a weekend day.
 *
 * The call takes the date itself or one arguments object. A weekend day is
 * any ISO weekday not listed in `workingDays`. The default working week is
 * Monday through Friday, so the weekend is Saturday and Sunday. Pass
 * `workingDays` to choose different open days, such as Sunday through
 * Thursday. The day is read in `timeZone`. An unusable zone, or a value
 * that is not a real date, returns `false`.
 *
 * @example
 * isWeekend({ date: "2026-11-28T00:00:00Z", timeZone: "UTC" }); // true
 * @example
 * isWeekend({
 *     date: "2026-11-27T00:00:00Z",
 *     timeZone: "UTC",
 *     workingDays: [1, 2, 3, 4, 7],
 * }); // true
 * @see {@link isBusinessDay} Reports whether a date falls on a business day.
 * @see {@link getNextWeekday} Finds the next date on a chosen weekday.
 */
export function isWeekend(
    input: DateInputType | IsWeekendArgumentsType,
): boolean {
    const { workingDays = defaultWorkingDays } = isArgumentsObject(input)
        ? input
        : {};
    const parts = getDateParts(input);

    return parts !== undefined && !workingDays.includes(parts.weekday);
}
