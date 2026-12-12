import type { DurationType } from "../types/duration.type.js";
import { durationBetweenInstants } from "../utils/arithmetic.util.js";
import { readIntervalOrUndefined } from "../utils/interval.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import { assertTimeUnit } from "../utils/unit.util.js";
import type { GetIntervalDurationArgumentsType } from "./get-interval-duration.type.js";

/**
 * Returns the length of an interval as a duration.
 *
 * Adding the result to `start` with `addDuration` in the same zone gives
 * `end` when the smallest unit is a millisecond. A date-only `start` or
 * `end` is midnight in `timeZone`. Weeks appear only when `largestUnit` is
 * `"week"`.
 *
 * @returns The duration, or `undefined` when the interval is not usable.
 * @throws {@link RangeError} When `largestUnit` is unknown or `timeZone` is not usable.
 * @example
 * getIntervalDuration({ interval: { start: new Date(0), end: new Date(90 * 60 * 1000) } }); // { hours: 1, minutes: 30 }
 */
export function getIntervalDuration({
    interval,
    timeZone,
    largestUnit = "day",
}: GetIntervalDurationArgumentsType): DurationType | undefined {
    const largest = assertTimeUnit({
        functionName: "getIntervalDuration",
        value: largestUnit,
        argumentName: "largestUnit",
    });
    const zone = resolveTimeZone({
        functionName: "getIntervalDuration",
        timeZone,
    });
    const checked = readIntervalOrUndefined({
        functionName: "getIntervalDuration",
        value: interval,
        timeZone: zone,
    });
    if (checked === undefined) return undefined;

    return durationBetweenInstants({
        functionName: "getIntervalDuration",
        laterEpoch: checked.end.getTime(),
        earlierEpoch: checked.start.getTime(),
        timeZone: zone,
        largestUnit: largest,
        smallestUnit: "millisecond",
    });
}
