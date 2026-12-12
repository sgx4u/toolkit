import type { TimeOfDayType } from "../types/time.type.js";
import { parseTimeOfDay } from "../parse-time-of-day/parse-time-of-day.js";
import { typeError } from "../utils/error.util.js";
import { readTimeOfDay } from "../utils/time-of-day.util.js";
import type { IsTimeOfDayInRangeArgumentsType } from "./is-time-of-day-in-range.type.js";

/**
 * Reports whether a time falls in a daily range.
 *
 * A range whose end is not after its start continues past midnight.
 * `22:00`–`06:00` contains `23:00` and `05:00`. The end is excluded
 * unless `includeEnd` is true. A `time` that is not a time of day returns
 * `false`.
 *
 * @throws {@link TypeError} When `range` or one of its bounds is not usable.
 * @example
 * isTimeOfDayInRange({
 *   time: { hour: 23, minute: 0, second: 0, millisecond: 0 },
 *   range: { start: "22:00", end: "06:00" },
 * }); // true
 */
export function isTimeOfDayInRange({
    time,
    range,
    includeEnd = false,
}: IsTimeOfDayInRangeArgumentsType): boolean {
    const start = readBound({
        bound: range?.start,
        argumentName: "range.start",
    });
    const end = readBound({ bound: range?.end, argumentName: "range.end" });
    const value = readTimeOfDay(time);
    if (value === undefined) return false;

    const isAfterStart = value >= start;
    const isBeforeEnd = includeEnd ? value <= end : value < end;

    return end > start
        ? isAfterStart && isBeforeEnd
        : isAfterStart || isBeforeEnd;
}

/**
 * @param argumentName - The parameter name used in an error.
 * @returns Milliseconds since midnight.
 * @throws {@link TypeError} When the bound cannot be read.
 */
function readBound({
    bound,
    argumentName,
}: {
    bound: TimeOfDayType | string | undefined;
    argumentName: string;
}): number {
    const value = readTimeOfDay(
        typeof bound === "string" ? parseTimeOfDay(bound) : bound,
    );
    if (value === undefined) {
        throw typeError({
            functionName: "isTimeOfDayInRange",
            argumentName,
            requirement: "a time of day",
            value: bound,
        });
    }

    return value;
}
