import { closestDate } from "../utils/compare.util.js";
import type { FindClosestDateIndexArgumentsType } from "./find-closest-date-index.type.js";

/**
 * Returns the index of the candidate nearest to a target.
 *
 * On a tie the earlier candidate wins. Equal candidates keep the first
 * index.
 *
 * @returns The index, `-1` for an empty list, or `undefined` when a value is not a real date.
 * @throws {@link TypeError} When `candidates` is not an array.
 * @throws {@link RangeError} When `timeZone` is not usable.
 * @example
 * findClosestDateIndex({
 *   target: "2024-01-01T12:00:00Z",
 *   candidates: ["2024-01-02T00:00:00Z", "2024-01-01T00:00:00Z"],
 * }); // 1
 */
export function findClosestDateIndex({
    target,
    candidates,
    timeZone,
}: FindClosestDateIndexArgumentsType): number | undefined {
    return closestDate({
        functionName: "findClosestDateIndex",
        target,
        candidates,
        timeZone,
    })?.index;
}
