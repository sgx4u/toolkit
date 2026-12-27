import type { IntervalType } from "../types/interval.type.js";
import { readIntervalOrUndefined } from "../utils/interval.util.js";
import { isUsableTimeZoneOption } from "../utils/time-zone.util.js";
import type { CreateIntervalArgumentsType } from "./create-interval.type.js";

/**
 * Builds a half-open interval from two dates.
 *
 * The result includes `start` and excludes `end`. `start` equal to `end` is
 * an empty interval and is valid. A date-only string is midnight in
 * `timeZone`. The returned `Date` objects are new, and the inputs are not
 * mutated. `end` before `start`, a side that is not a real date, or a
 * `timeZone` the runtime cannot use gives `undefined`.
 *
 * @example
 * createInterval({
 *     start: "2026-01-01T00:00:00Z",
 *     end: "2026-01-02T00:00:00Z",
 * })?.start.toISOString() // "2026-01-01T00:00:00.000Z"
 * @example
 * createInterval({
 *     start: "2026-01-01",
 *     end: "2026-01-02",
 *     timeZone: "Asia/Tokyo",
 * })?.start.toISOString() // "2025-12-31T15:00:00.000Z"
 * @see {@link isValidInterval} Reports whether a value is a usable interval.
 * @see {@link isWithinInterval} Tests an instant against `[start, end)`.
 * @see {@link parseNaturalDateRange} Parses an English date range.
 * @see {@link bucketDatesByUnit} Groups dates into buckets that can cover an interval.
 */
export function createInterval(
    createIntervalArguments: CreateIntervalArgumentsType,
): IntervalType | undefined {
    const { start, end, timeZone } = createIntervalArguments;
    if (!isUsableTimeZoneOption(timeZone)) return undefined;

    return readIntervalOrUndefined({
        value: { start, end },
        timeZone,
    });
}
