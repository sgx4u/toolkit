import { readDateList } from "../utils/compare.util.js";
import type { CompareDatesArgumentsType } from "./compare-dates.type.js";

/**
 * Compares two instants.
 *
 * The result is `-1` when `first` is earlier, `1` when it is later, and
 * `0` when the instants match. Equal instants compare as `0` even when
 * one is a `Date` and the other is an ISO string. A value that is not a
 * real date, or an unusable `timeZone`, gives `undefined`. A date-only
 * string is midnight in `timeZone`. The inputs are not mutated.
 *
 * @returns `-1`, `0`, `1`, or `undefined` when either value cannot be used.
 * @example
 * compareDates({ first: "2024-01-02T00:00:00Z", second: "2024-01-01T00:00:00Z" }) // 1
 * compareDates({ first: "2024-06-15T12:00:00.000Z", second: "2024-06-15T12:00:00.000Z" }) // 0
 * compareDates({ first: "2024-01-01T00:00:00Z", second: "2024-01-02T00:00:00Z" }) // -1
 * @see {@link sortDates} Returns a new array in instant order.
 * @see {@link clampDate} Limits a date to an inclusive range.
 * @see {@link findClosestDate} Returns the candidate nearest to a target.
 */
export function compareDates(
    compareDatesArguments: CompareDatesArgumentsType,
): -1 | 0 | 1 | undefined {
    const { first, second, timeZone } = compareDatesArguments;
    const dates = readDateList({ values: [first, second], timeZone });
    if (dates === undefined) return undefined;

    const [firstDate, secondDate] = dates as [Date, Date];
    if (firstDate < secondDate) return -1;
    if (firstDate > secondDate) return 1;

    return 0;
}
