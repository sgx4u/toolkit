import { closestDate } from "../utils/compare.util.js";
import type { FindClosestDateArgumentsType } from "./find-closest-date.type.js";

/**
 * Returns the candidate nearest to a target.
 *
 * On a tie the earlier candidate wins. When two candidates are the same
 * instant, the first one in the list wins.
 *
 * @returns A new `Date`, or `undefined` when the list is empty or a value is not a real date.
 * @throws {@link TypeError} When `candidates` is not an array.
 * @throws {@link RangeError} When `timeZone` is not usable.
 * @example
 * findClosestDate({
 *   target: "2024-01-01T12:00:00Z",
 *   candidates: ["2024-01-01T00:00:00Z", "2024-01-02T00:00:00Z"],
 * })?.toISOString(); // "2024-01-01T00:00:00.000Z"
 */
export function findClosestDate({
    target,
    candidates,
    timeZone,
}: FindClosestDateArgumentsType): Date | undefined {
    return closestDate({
        functionName: "findClosestDate",
        timeZone,
        target,
        candidates,
    })?.date;
}
