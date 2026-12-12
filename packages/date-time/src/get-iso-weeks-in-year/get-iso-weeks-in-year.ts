import { isoWeeksInYear } from "../utils/week.util.js";

/**
 * Returns the number of ISO weeks in a year.
 *
 * @returns `53` when the year has an ISO week 53, otherwise `52`, or `undefined` when `year` is not an integer.
 * @example
 * getIsoWeeksInYear(2020); // 53
 */
export function getIsoWeeksInYear(year: number): 52 | 53 | undefined {
    if (typeof year !== "number" || !Number.isInteger(year)) return undefined;

    return isoWeeksInYear(year);
}
