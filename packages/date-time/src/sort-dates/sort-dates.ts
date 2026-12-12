import { rangeError } from "../utils/error.util.js";
import type { SortDatesArgumentsType } from "./sort-dates.type.js";
import { readDateList } from "../utils/compare.util.js";

/**
 * Returns a new array of dates in time order.
 *
 * The input array is not sorted or changed. Equal instants keep their
 * original relative order.
 *
 * @returns A new array of new `Date` objects, or `undefined` when `dates` contains an unusable date.
 * @throws {@link TypeError} When `dates` is not an array.
 * @throws {@link RangeError} When `order` is not a known direction, or `timeZone` is not usable.
 * @example
 * sortDates({ dates: ["2024-01-02T00:00:00Z", "2024-01-01T00:00:00Z"] })?.map((date) => date.toISOString()); // ["2024-01-01T00:00:00.000Z", "2024-01-02T00:00:00.000Z"]
 */
export function sortDates({
    dates,
    order = "ascending",
    timeZone,
}: SortDatesArgumentsType): Date[] | undefined {
    if (order !== "ascending" && order !== "descending") {
        throw rangeError({
            functionName: "sortDates",
            argumentName: "order",
            requirement: `"ascending" or "descending"`,
            value: order,
        });
    }

    const direction = order === "ascending" ? 1 : -1;
    return readDateList({
        functionName: "sortDates",
        values: dates,
        argumentName: "dates",
        timeZone,
    })?.sort((left, right) => (left.getTime() - right.getTime()) * direction);
}
