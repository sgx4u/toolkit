import { isArgumentsObject } from "../utils/arguments.util.js";
import { readDateList } from "../utils/compare.util.js";
import type { DateInputType } from "../types/date-input.type.js";
import type { SortDatesArgumentsType } from "./sort-dates.type.js";

/**
 * Returns a new array of dates in time order.
 *
 * The call takes the list itself or one arguments object; an argument that is
 * an array is the list. The input array is not sorted or changed. Each result
 * is a new `Date`. Equal instants keep their original relative order.
 * Ordering compares absolute instants. An empty list returns an empty array.
 * An entry that is not a real date or an unusable `timeZone` gives
 * `undefined`. A date-only string is midnight in `timeZone`.
 *
 * @returns A new array of new `Date` objects, or `undefined` when `dates` contains an unusable date.
 * @example
 * sortDates({ dates: ["2024-01-02T00:00:00Z", "2024-01-01T00:00:00Z"] })?.map((date) => date.toISOString()) // ["2024-01-01T00:00:00.000Z", "2024-01-02T00:00:00.000Z"]
 * sortDates({ dates: ["2024-01-02T00:00:00Z", "2024-01-01T00:00:00Z"], order: "descending" })?.[0]?.toISOString() // "2024-01-02T00:00:00.000Z"
 * sortDates({ dates: [] })?.length // 0
 * @see {@link compareDates} Compares two dates for `Array#sort`.
 * @see {@link getEarliestDate} Returns the earliest date in a list.
 * @see {@link removeDuplicateDates} Keeps the first date of each unit.
 * @see {@link getLatestDate} Returns the latest date in a list.
 */
export function sortDates(
    input: readonly DateInputType[] | SortDatesArgumentsType,
): Date[] | undefined {
    const {
        dates,
        order = "ascending",
        timeZone,
    }: SortDatesArgumentsType = isArgumentsObject(input)
        ? input
        : { dates: input };

    const direction = order === "ascending" ? 1 : -1;

    return readDateList({
        values: dates,
        timeZone,
    })?.sort((left, right) => (left.getTime() - right.getTime()) * direction);
}
