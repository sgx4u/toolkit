import { closestDate } from "../utils/compare.util.js";
import type { FindClosestDateArgumentsType } from "./find-closest-date.type.js";

/**
 * Returns the candidate nearest to a target.
 *
 * On a tie the earlier candidate wins. When two candidates are the same
 * instant, the first one in the list wins. An empty list and a `target`
 * or candidate that is not a real date, or an unusable `timeZone`, give
 * `undefined`. The array is not reordered, and the result is a new
 * `Date`. A date-only string is midnight in `timeZone`.
 *
 * @returns A new `Date`, or `undefined` when the list is empty or a value is not a real date.
 * @example
 * findClosestDate({ target: "2024-01-01T12:00:00Z", candidates: ["2024-01-01T00:00:00Z", "2024-01-02T00:00:00Z"] })?.toISOString() // "2024-01-01T00:00:00.000Z"
 * findClosestDate({ target: "2024-01-01T00:00:00Z", candidates: [] }) // undefined
 * @see {@link findClosestDateIndex} Returns the index of that candidate.
 * @see {@link getEarliestDate} Returns the earliest instant in a list.
 * @see {@link compareDates} Orders two instants.
 * @see {@link getLatestDate} Returns the latest date in a list.
 */
export function findClosestDate(
    findClosestDateArguments: FindClosestDateArgumentsType,
): Date | undefined {
    const { target, candidates, timeZone } = findClosestDateArguments;

    return closestDate({
        timeZone,
        target,
        candidates,
    })?.date;
}
