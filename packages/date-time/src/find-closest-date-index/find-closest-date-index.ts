import { closestDate } from "../utils/compare.util.js";
import type { FindClosestDateIndexArgumentsType } from "./find-closest-date-index.type.js";

/**
 * Returns the index of the candidate nearest to a target.
 *
 * On a tie the earlier candidate wins. Equal candidates keep the first
 * index. An empty list returns `-1`. A `target` or candidate that is not
 * a real date, or an unusable `timeZone`, gives `undefined`. A date-only
 * string is midnight in `timeZone`. The array is not reordered.
 *
 * @returns The index, `-1` for an empty list, or `undefined` when a value is not a real date.
 * @example
 * findClosestDateIndex({ target: "2024-01-01T12:00:00Z", candidates: ["2024-01-02T00:00:00Z", "2024-01-01T00:00:00Z"] }) // 1
 * findClosestDateIndex({ target: "2024-01-01T00:00:00Z", candidates: [] }) // -1
 * @see {@link findClosestDate} Returns the date at that index.
 * @see {@link getEarliestDate} Returns the earliest instant in a list.
 */
export function findClosestDateIndex(
    findClosestDateIndexArguments: FindClosestDateIndexArgumentsType,
): number | undefined {
    const { target, candidates, timeZone } = findClosestDateIndexArguments;

    return closestDate({
        target,
        candidates,
        timeZone,
    })?.index;
}
