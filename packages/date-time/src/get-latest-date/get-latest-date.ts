import { isArgumentsObject } from "../utils/arguments.util.js";
import { extremeDate } from "../utils/compare.util.js";
import type { DateInputType } from "../types/date-input.type.js";
import type { GetLatestDateArgumentsType } from "./get-latest-date.type.js";

/**
 * Returns the latest date in a list.
 *
 * The call takes the list itself or one arguments object; an argument that
 * is an array is the list. The input array is not reordered, and the
 * result is a new `Date`. An empty list, an entry that is not a real
 * date, or an unusable `timeZone` gives `undefined`. A date-only string
 * is midnight in `timeZone`.
 *
 * @returns A new `Date`, or `undefined` when the list is empty or holds a value that is not a real date.
 * @example
 * getLatestDate({ dates: ["2024-01-01T00:00:00Z", "2024-01-02T00:00:00Z"] })?.toISOString() // "2024-01-02T00:00:00.000Z"
 * getLatestDate({ dates: ["2024-01-02T00:00:00Z", "2024-01-01T00:00:00Z"] })?.toISOString() // "2024-01-02T00:00:00.000Z"
 * getLatestDate({ dates: [] }) // undefined
 * @see {@link getEarliestDate} Returns the earliest date in a list.
 * @see {@link findClosestDate} Returns the candidate nearest to a target.
 * @see {@link sortDates} Returns a new array of dates in time order.
 */
export function getLatestDate(
    input: readonly DateInputType[] | GetLatestDateArgumentsType,
): Date | undefined {
    const { dates, timeZone }: GetLatestDateArgumentsType = isArgumentsObject(
        input,
    )
        ? input
        : { dates: input };

    return extremeDate({
        timeZone,
        dates,
        direction: "latest",
    });
}
