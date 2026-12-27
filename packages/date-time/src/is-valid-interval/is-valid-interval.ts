import { isArgumentsObject } from "../utils/arguments.util.js";
import { readIntervalOrUndefined } from "../utils/interval.util.js";
import { isUsableTimeZoneOption } from "../utils/time-zone.util.js";
import type { IsValidIntervalArgumentsType } from "./is-valid-interval.type.js";

/**
 * Reports whether a value is a half-open interval.
 *
 * The call takes the value itself or one arguments object that has a `value`
 * field and no `start` or `end`, so an interval with a `value` of its own is
 * tested as an interval. Both sides must be real dates and `end` must not be
 * before `start`. `start` equal to `end` is an empty interval and is valid. A
 * date-only side is midnight in `timeZone`, so the zone can decide whether
 * the end is before the start. Any other bad value returns `false`, including
 * a `timeZone` the runtime cannot use.
 *
 * @throws An error that a getter on the caller's own object throws.
 * @example
 * isValidInterval({ start: new Date(0), end: new Date(1) }) // true
 * @example
 * isValidInterval({ start: new Date(0), end: new Date(0) }) // true
 * @example
 * isValidInterval({ start: new Date(1), end: new Date(0) }) // false
 * @see {@link isWithinInterval} Tests an instant against an interval.
 * @see {@link getIntervalIntersection} Returns the shared part of two intervals.
 * @see {@link mergeIntervals} Joins overlapping intervals.
 * @see {@link createInterval} Builds a half-open interval.
 */
export function isValidInterval(
    input: unknown | IsValidIntervalArgumentsType,
): boolean {
    const { value, timeZone }: IsValidIntervalArgumentsType =
        isIntervalArguments(input) ? input : { value: input };
    if (!isUsableTimeZoneOption(timeZone)) return false;

    return readIntervalOrUndefined({ value, timeZone }) !== undefined;
}

/** Whether `input` is the arguments object of `isValidInterval`. */
function isIntervalArguments(
    input: unknown,
): input is IsValidIntervalArgumentsType {
    // An interval may carry a `value` of its own, such as a price.
    return (
        isArgumentsObject(input) &&
        Object.prototype.hasOwnProperty.call(input, "value") &&
        !("start" in (input as object)) &&
        !("end" in (input as object))
    );
}
