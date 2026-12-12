import { extremeDate } from "../utils/compare.util.js";
import type { GetEarliestDateArgumentsType } from "./get-earliest-date.type.js";

/**
 * Returns the earliest date in a list.
 *
 * The input array is not reordered.
 *
 * @returns A new `Date`, or `undefined` when the list is empty or holds a value that is not a real date.
 * @throws {@link TypeError} When `dates` is not an array.
 * @throws {@link RangeError} When `timeZone` is not usable.
 * @example
 * getEarliestDate({ dates: ["2024-01-02T00:00:00Z", "2024-01-01T00:00:00Z"] })?.toISOString(); // "2024-01-01T00:00:00.000Z"
 */
export function getEarliestDate({
    dates,
    timeZone,
}: GetEarliestDateArgumentsType): Date | undefined {
    return extremeDate({
        functionName: "getEarliestDate",
        timeZone,
        dates,
        direction: "earliest",
    });
}
