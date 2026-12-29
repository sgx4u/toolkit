import { isArgumentsObject } from "../utils/arguments.util.js";
import { extremeDate } from "../utils/compare.util.js";
import type { DateInputType } from "../types/date-input.type.js";
import type { GetEarliestDateArgumentsType } from "./get-earliest-date.type.js";

/**
 * Returns the earliest date in a list.
 *
 * The call takes the list itself or one arguments object; an argument that
 * is an array is the list. The input array is not reordered, and the
 * result is a new `Date`. An empty list, an entry that is not a real
 * date, or an unusable `timeZone` gives `undefined`. A date-only string
 * is midnight in `timeZone`.
 *
 * @returns A new `Date`, or `undefined` when the list is empty or holds a value that is not a real date.
 * @example
 * getEarliestDate({ dates: ["2024-01-02T00:00:00Z", "2024-01-01T00:00:00Z"] })?.toISOString() // "2024-01-01T00:00:00.000Z"
 * getEarliestDate({ dates: ["2024-06-01T00:00:00Z", 1_700_000_000_000, "2024-01-01T00:00:00Z"] })?.toISOString() // "2023-11-14T22:13:20.000Z"
 * getEarliestDate({ dates: [] }) // undefined
 * @see {@link getLatestDate} Returns the latest date in a list.
 * @see {@link findClosestDate} Returns the candidate nearest to a target.
 * @see {@link sortDates} Returns a new array of dates in time order.
 * @see {@link findClosestDateIndex} Returns the index of the candidate nearest to a target.
 */
export function getEarliestDate(
    input: readonly DateInputType[] | GetEarliestDateArgumentsType,
): Date | undefined {
    const { dates, timeZone }: GetEarliestDateArgumentsType = isArgumentsObject(
        input,
    )
        ? input
        : { dates: input };

    return extremeDate({
        timeZone,
        dates,
        direction: "earliest",
    });
}
