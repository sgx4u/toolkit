import { readIntervalOrUndefined } from "../utils/interval.util.js";
import { isUsableTimeZoneOption } from "../utils/time-zone.util.js";
import type { DoesIntervalContainArgumentsType } from "./does-interval-contain.type.js";

/**
 * Reports whether one half-open interval contains another.
 *
 * Intervals are half-open, `[start, end)`. The result is `true` when
 * `outer.start <= inner.start` and `inner.end <= outer.end`. An interval
 * contains itself. An empty `inner` (`start` equals `end`) is contained
 * when its instant lies from `outer.start` through `outer.end` inclusive.
 * Either interval unusable, including a side that is not a real date or
 * an `end` before `start`, or a `timeZone` the runtime cannot use, gives
 * `false`. The inputs are not mutated.
 *
 * @example
 * doesIntervalContain({
 *     outer: { start: new Date(0), end: new Date(10) },
 *     inner: { start: new Date(2), end: new Date(8) },
 * }) // true
 * doesIntervalContain({
 *     outer: { start: new Date(0), end: new Date(10) },
 *     inner: { start: new Date(0), end: new Date(10) },
 * }) // true
 * doesIntervalContain({
 *     outer: { start: new Date(0), end: new Date(10) },
 *     inner: { start: new Date(10), end: new Date(10) },
 * }) // true
 * doesIntervalContain({
 *     outer: { start: new Date(0), end: new Date(10) },
 *     inner: { start: new Date(8), end: new Date(12) },
 * }) // false
 * @see {@link doIntervalsOverlap} Reports whether two intervals share an instant.
 * @see {@link getIntervalIntersection} Returns the shared part of two intervals.
 * @see {@link isWithinInterval} Tests one instant against an interval.
 */
export function doesIntervalContain(
    doesIntervalContainArguments: DoesIntervalContainArgumentsType,
): boolean {
    const { outer, inner, timeZone } = doesIntervalContainArguments;
    if (!isUsableTimeZoneOption(timeZone)) return false;

    const outerInterval = readIntervalOrUndefined({
        value: outer,
        timeZone,
    });
    const innerInterval = readIntervalOrUndefined({
        value: inner,
        timeZone,
    });
    if (outerInterval === undefined || innerInterval === undefined) {
        return false;
    }

    const outerStart = outerInterval.start.getTime();
    const outerEnd = outerInterval.end.getTime();
    const innerStart = innerInterval.start.getTime();
    const innerEnd = innerInterval.end.getTime();

    return innerStart >= outerStart && innerEnd <= outerEnd;
}
