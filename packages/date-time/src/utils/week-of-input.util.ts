import type { GetWeekOfYearArgumentsType } from "../get-week-of-year/get-week-of-year.type.js";
import type { GetWeekYearArgumentsType } from "../get-week-year/get-week-year.type.js";
import { getDateParts } from "../get-date-parts/get-date-parts.js";
import type { DateInputType } from "../types/date-input.type.js";
import { isArgumentsObject } from "./arguments.util.js";
import { readIntegerInRange } from "./integer.util.js";
import { weekOfDate } from "./week.util.js";

/**
 * Finds the week of a date, for `getWeekOfYear` and `getWeekYear`.
 *
 * @returns The week and the year it belongs to, or `undefined` when the date or an option is not usable.
 */
export function weekOfInput(
    input:
        DateInputType | GetWeekOfYearArgumentsType | GetWeekYearArgumentsType,
): ReturnType<typeof weekOfDate> | undefined {
    const { weekStartsOn = 1, minimumDaysInFirstWeek: minimumDaysOption = 1 } =
        isArgumentsObject(input) ? input : {};
    const minimumDaysInFirstWeek = readIntegerInRange({
        value: minimumDaysOption,
        minimum: 1,
        maximum: 7,
    });
    const parts = getDateParts(input);
    if (minimumDaysInFirstWeek === undefined || parts === undefined) {
        return undefined;
    }

    return weekOfDate({ ...parts, weekStartsOn, minimumDaysInFirstWeek });
}
