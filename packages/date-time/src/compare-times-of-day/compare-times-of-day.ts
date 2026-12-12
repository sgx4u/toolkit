import { readTimeOfDay } from "../utils/time-of-day.util.js";
import type { CompareTimesOfDayArgumentsType } from "./compare-times-of-day.type.js";

/**
 * Compares two times of day.
 *
 * @returns `-1`, `0`, or `1`, or `undefined` when either value is not a time of day.
 * @example
 * compareTimesOfDay({
 *   first: { hour: 9, minute: 0, second: 0, millisecond: 0 },
 *   second: { hour: 17, minute: 0, second: 0, millisecond: 0 },
 * }); // -1
 */
export function compareTimesOfDay({
    first,
    second,
}: CompareTimesOfDayArgumentsType): -1 | 0 | 1 | undefined {
    const firstValue = readTimeOfDay(first);
    const secondValue = readTimeOfDay(second);
    if (firstValue === undefined || secondValue === undefined) return undefined;

    if (firstValue < secondValue) return -1;
    if (firstValue > secondValue) return 1;

    return 0;
}
