import { extremeDate } from "../utils/compare.util.js";
import type { GetLatestDateArgumentsType } from "./get-latest-date.type.js";

/**
 * Returns the latest date in a list.
 *
 * The input array is not reordered.
 *
 * @returns A new `Date`, or `undefined` when the list is empty or holds a value that is not a real date.
 * @throws {@link TypeError} When `dates` is not an array.
 * @throws {@link RangeError} When `timeZone` is not usable.
 * @example
 * getLatestDate({ dates: ["2024-01-01T00:00:00Z", "2024-01-02T00:00:00Z"] })?.toISOString(); // "2024-01-02T00:00:00.000Z"
 */
export function getLatestDate({
    dates,
    timeZone,
}: GetLatestDateArgumentsType): Date | undefined {
    return extremeDate({
        functionName: "getLatestDate",
        timeZone,
        dates,
        direction: "latest",
    });
}
