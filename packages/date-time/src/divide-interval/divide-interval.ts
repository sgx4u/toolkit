import type { IntervalType } from "../types/interval.type.js";
import { readIntegerInRange } from "../utils/integer.util.js";
import { readIntervalOrUndefined } from "../utils/interval.util.js";
import { isUsableTimeZoneOption } from "../utils/time-zone.util.js";
import type { DivideIntervalArgumentsType } from "./divide-interval.type.js";

const maximumPartCount = 100_000;

/**
 * Splits an interval into equal parts of elapsed milliseconds.
 *
 * Part lengths differ by at most one millisecond, and the extra milliseconds
 * go to the earlier parts. The parts are in order and cover the whole
 * interval. An empty interval is split into empty parts. The inputs are not
 * mutated. A date-only string is midnight in `timeZone`. An interval that is
 * not usable, a `partCount` that is not a whole number from 1 through 100000,
 * or a `timeZone` the runtime cannot use gives `undefined`.
 *
 * @example
 * divideInterval({
 *     interval: { start: new Date(0), end: new Date(10) },
 *     partCount: 2,
 * })?.map((part) => [part.start.getTime(), part.end.getTime()]) // [[0, 5], [5, 10]]
 * @example
 * divideInterval({
 *     interval: { start: new Date(0), end: new Date(10) },
 *     partCount: 3,
 * })?.map((part) => [part.start.getTime(), part.end.getTime()]) // [[0, 4], [4, 7], [7, 10]]
 * @see {@link splitInterval} Cuts an interval into pieces of a fixed step.
 * @see {@link getIntervalDuration} Returns the length of an interval.
 */
export function divideInterval(
    divideIntervalArguments: DivideIntervalArgumentsType,
): IntervalType[] | undefined {
    const { interval, partCount, timeZone } = divideIntervalArguments;
    if (!isUsableTimeZoneOption(timeZone)) return undefined;

    const count = readIntegerInRange({
        value: partCount,
        minimum: 1,
        maximum: maximumPartCount,
    });
    if (count === undefined) return undefined;

    const checked = readIntervalOrUndefined({ value: interval, timeZone });
    if (checked === undefined) return undefined;

    const start = checked.start.getTime();
    const length = checked.end.getTime() - start;
    const base = Math.floor(length / count);
    const remainder = length - base * count;
    const parts: IntervalType[] = [];
    let cursor = start;
    for (let index = 0; index < count; index += 1) {
        const size = base + (index < remainder ? 1 : 0);
        const next = cursor + size;
        parts.push({ start: new Date(cursor), end: new Date(next) });
        cursor = next;
    }

    return parts;
}
