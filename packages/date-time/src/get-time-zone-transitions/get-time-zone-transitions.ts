import type { TimeZoneTransitionType } from "../types/time-zone.type.js";
import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";
import { readIntervalOrUndefined } from "../utils/interval.util.js";
import { readTimeZoneName } from "../utils/time-zone.util.js";
import { transitionsBetween } from "../utils/transition.util.js";
import type { GetTimeZoneTransitionsArgumentsType } from "./get-time-zone-transitions.type.js";

const maximumSpan = /* @__PURE__ */ (() =>
    50 * 365.25 * MILLISECONDS_PER_DAY)();

/**
 * Returns every offset change inside an interval.
 *
 * Transitions are oldest first. The interval is half-open: a transition at
 * `start` is included and a transition at `end` is not. An empty interval
 * and a fixed offset contribute nothing, so the result is an empty list.
 * An interval with a date that is not real, or an end before its start,
 * gives `undefined`. An interval longer than 50 years, counted as
 * `50 * 365.25` days, also gives `undefined`. A zone the runtime cannot
 * use gives `undefined`. Each returned `instant` is a `Date` that does not
 * share an object with the input, and the input is not mutated.
 *
 * @returns The transitions, oldest first, or `undefined` when the call
 * cannot produce a list.
 * @example
 * getTimeZoneTransitions({
 *   interval: {
 *     start: new Date("2024-03-10T00:00:00Z"),
 *     end: new Date("2024-03-11T00:00:00Z"),
 *   },
 *   timeZone: "America/New_York",
 * })?.[0]?.instant.toISOString(); // "2024-03-10T07:00:00.000Z"
 * getTimeZoneTransitions({
 *   interval: {
 *     start: new Date("2024-01-01T00:00:00Z"),
 *     end: new Date("2025-01-01T00:00:00Z"),
 *   },
 *   timeZone: "America/New_York",
 * })?.length; // 2
 * getTimeZoneTransitions({
 *   interval: {
 *     start: new Date("2024-01-01T00:00:00Z"),
 *     end: new Date("2025-01-01T00:00:00Z"),
 *   },
 *   timeZone: "UTC",
 * })?.length; // 0
 * @see {@link getNextTimeZoneTransition} Finds the next offset change.
 * @see {@link getPreviousTimeZoneTransition} Finds the previous offset change.
 * @see {@link getWallTimeStatus} Reports whether a wall time is skipped or repeated.
 */
export function getTimeZoneTransitions(
    getTimeZoneTransitionsArguments: GetTimeZoneTransitionsArgumentsType,
): TimeZoneTransitionType[] | undefined {
    const { interval, timeZone } = getTimeZoneTransitionsArguments;
    const zone = readTimeZoneName({ timeZone });
    if (zone === undefined) return undefined;

    const checked = readIntervalOrUndefined({
        value: interval,
        timeZone: zone,
    });
    if (checked === undefined) return undefined;

    const start = checked.start.getTime();
    const end = checked.end.getTime();
    if (end - start > maximumSpan) return undefined;

    return transitionsBetween({ start, end, timeZone: zone });
}
