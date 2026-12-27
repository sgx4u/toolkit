import type { DurationType } from "../types/duration.type.js";
import type { IntervalInputType } from "../types/interval.type.js";
import { durationBetweenInstants } from "../utils/arithmetic.util.js";
import { readIntervalOrUndefined } from "../utils/interval.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { GetIntervalDurationArgumentsType } from "./get-interval-duration.type.js";

/**
 * Returns the length of an interval as a duration.
 *
 * The call takes the interval itself or one arguments object. An object that
 * has an `interval` field is the arguments object. Adding the result to
 * `start` with `addDuration` in the same zone gives `end` when the smallest
 * unit is a millisecond. A date-only `start` or `end` is midnight in
 * `timeZone`. Weeks appear only when `largestUnit` is `"week"`. An empty
 * interval gives `{}`. A local day across a clock change still counts as one
 * day when `largestUnit` is `"day"`, and as 23 or 25 hours when it is
 * `"hour"`. The inputs are not mutated. An interval that is not usable or a
 * `timeZone` the runtime cannot use gives `undefined`.
 *
 * @example
 * getIntervalDuration({ start: "2026-01-01", end: "2026-02-01" }) // { days: 31 }
 * @example
 * getIntervalDuration({
 *     interval: { start: new Date(0), end: new Date(90 * 60 * 1000) },
 * }) // { hours: 1, minutes: 30 }
 * @example
 * getIntervalDuration({
 *     interval: {
 *         start: new Date("2026-01-01T00:00:00Z"),
 *         end: new Date("2026-01-03T00:00:00Z"),
 *     },
 *     timeZone: "UTC",
 * }) // { days: 2 }
 * @example
 * getIntervalDuration({
 *     interval: {
 *         start: new Date("2026-01-01T00:00:00Z"),
 *         end: new Date("2026-01-03T00:00:00Z"),
 *     },
 *     timeZone: "UTC",
 *     largestUnit: "hour",
 * }) // { hours: 48 }
 * @see {@link getIntervalGaps} Returns the uncovered time between intervals.
 * @see {@link millisecondsToDuration} Turns a millisecond count into a duration.
 * @see {@link listDatesInInterval} Lists the dates inside an interval.
 * @see {@link addDuration} Adds a duration to a date.
 * @see {@link divideInterval} Splits an interval into equal parts of elapsed milliseconds.
 * @see {@link isValidDuration} Reports whether a value is a duration.
 * @see {@link splitInterval} Splits an interval into consecutive pieces of `step`.
 */
export function getIntervalDuration(
    input: IntervalInputType | GetIntervalDurationArgumentsType,
): DurationType | undefined {
    const {
        interval,
        timeZone,
        largestUnit = "day",
    }: GetIntervalDurationArgumentsType = "interval" in input
        ? input
        : { interval: input };

    const zone = resolveTimeZone({ timeZone });
    if (zone === undefined) return undefined;

    const checked = readIntervalOrUndefined({
        value: interval,
        timeZone: zone,
    });
    if (checked === undefined) return undefined;

    return durationBetweenInstants({
        laterEpoch: checked.end.getTime(),
        earlierEpoch: checked.start.getTime(),
        timeZone: zone,
        largestUnit,
        smallestUnit: "millisecond",
    });
}
