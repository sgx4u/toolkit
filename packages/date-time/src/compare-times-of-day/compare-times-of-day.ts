import { readTimeOfDay } from "../utils/time-of-day.util.js";
import type { CompareTimesOfDayArgumentsType } from "./compare-times-of-day.type.js";

/**
 * Compares two times of day.
 *
 * The result is `-1` when `first` is earlier, `1` when it is later, and `0`
 * when every field matches. Milliseconds count, so midnight is before
 * `00:00:00.001`. A value that is not a time of day is `undefined`.
 *
 * @returns `-1`, `0`, or `1`, or `undefined` when either value is not a time of day.
 * @example
 * compareTimesOfDay({
 *     first: { hour: 9, minute: 0, second: 0, millisecond: 0 },
 *     second: { hour: 17, minute: 0, second: 0, millisecond: 0 },
 * }) // -1
 * compareTimesOfDay({
 *     first: { hour: 0, minute: 0, second: 0, millisecond: 0 },
 *     second: { hour: 23, minute: 59, second: 59, millisecond: 999 },
 * }) // -1
 * @see {@link addToTimeOfDay} Adds a duration to a time of day.
 * @see {@link isTimeOfDayInRange} Tests membership in a daily range.
 */
export function compareTimesOfDay(
    compareTimesOfDayArguments: CompareTimesOfDayArgumentsType,
): -1 | 0 | 1 | undefined {
    const { first, second } = compareTimesOfDayArguments;
    const firstValue = readTimeOfDay(first);
    const secondValue = readTimeOfDay(second);
    if (firstValue === undefined || secondValue === undefined) return undefined;

    if (firstValue < secondValue) return -1;
    if (firstValue > secondValue) return 1;

    return 0;
}
