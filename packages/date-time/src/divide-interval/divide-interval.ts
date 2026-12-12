import type { IntervalType } from "../types/interval.type.js";
import { assertIntegerInRange } from "../utils/assert.util.js";
import { readIntervalOrUndefined } from "../utils/interval.util.js";
import type { DivideIntervalArgumentsType } from "./divide-interval.type.js";

const maximumPartCount = 100_000;

/**
 * Splits an interval into equal parts.
 *
 * Part lengths differ by at most one millisecond. The parts are in order
 * and cover the whole interval.
 *
 * @returns The parts, or `undefined` when the interval is not usable.
 * @throws {@link TypeError} When `partCount` is not a number.
 * @throws {@link RangeError} When `partCount` is not an integer from 1 to 100000.
 * @example
 * divideInterval({
 *   interval: { start: new Date(0), end: new Date(10) },
 *   partCount: 2,
 * })?.map((part) => part.end.getTime()); // [5, 10]
 */
export function divideInterval({
    interval,
    partCount,
}: DivideIntervalArgumentsType): IntervalType[] | undefined {
    assertIntegerInRange({
        functionName: "divideInterval",
        value: partCount,
        argumentName: "partCount",
        minimum: 1,
        maximum: maximumPartCount,
    });

    const checked = readIntervalOrUndefined({
        functionName: "divideInterval",
        value: interval,
    });
    if (checked === undefined) return undefined;

    const start = checked.start.getTime();
    const length = checked.end.getTime() - start;
    const base = Math.floor(length / partCount);
    const remainder = length - base * partCount;
    const parts: IntervalType[] = [];
    let cursor = start;
    for (let index = 0; index < partCount; index += 1) {
        const size = base + (index < remainder ? 1 : 0);
        const next = cursor + size;
        parts.push({ start: new Date(cursor), end: new Date(next) });
        cursor = next;
    }

    return parts;
}
