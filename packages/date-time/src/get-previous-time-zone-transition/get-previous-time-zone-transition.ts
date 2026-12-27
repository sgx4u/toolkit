import type { TimeZoneTransitionType } from "../types/time-zone.type.js";
import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";
import { readDateInput } from "../utils/date-input.util.js";
import { readTimeZoneName } from "../utils/time-zone.util.js";
import { transitionsBetween } from "../utils/transition.util.js";
import type { GetPreviousTimeZoneTransitionArgumentsType } from "./get-previous-time-zone-transition.type.js";

const searchWindow = /* @__PURE__ */ (() =>
    2 * 365.25 * MILLISECONDS_PER_DAY)();

/**
 * Returns the previous offset change, searching up to two years back.
 *
 * A transition at the exact instant is not returned. The search looks at
 * most two years back, counted as `2 * 365.25` days. A fixed offset never
 * changes, so the result is `undefined`. A date-only string is midnight in
 * the named zone. A date that is not a real date, or a zone the runtime
 * cannot use, gives `undefined`. The returned `instant` is a `Date` that
 * does not share an object with the input, and the input is not mutated.
 *
 * @returns The transition, or `undefined` when none occurs within two
 * years or the call cannot produce one.
 * @example
 * getPreviousTimeZoneTransition({
 *   date: "2024-03-11T00:00:00Z",
 *   timeZone: "America/New_York",
 * })?.instant.toISOString(); // "2024-03-10T07:00:00.000Z"
 * getPreviousTimeZoneTransition({
 *   date: "2024-11-04T00:00:00Z",
 *   timeZone: "America/New_York",
 * })?.instant.toISOString(); // "2024-11-03T06:00:00.000Z"
 * getPreviousTimeZoneTransition({
 *   date: "2024-06-01T00:00:00Z",
 *   timeZone: "+05:30",
 * }); // undefined
 * @see {@link getNextTimeZoneTransition} Finds the next offset change.
 * @see {@link getTimeZoneTransitions} Lists every offset change in an interval.
 * @see {@link getUtcOffset} Reads the offset at an instant.
 */
export function getPreviousTimeZoneTransition(
    getPreviousTimeZoneTransitionArguments: GetPreviousTimeZoneTransitionArgumentsType,
): TimeZoneTransitionType | undefined {
    const { date, timeZone } = getPreviousTimeZoneTransitionArguments;
    const zone = readTimeZoneName({ timeZone });
    if (zone === undefined) return undefined;

    const instant = readDateInput({
        value: date,
        timeZone: zone,
    });
    if (instant === undefined) return undefined;

    const end = instant.getTime();
    const transitions = transitionsBetween({
        start: end - searchWindow,
        end,
        timeZone: zone,
    });

    return transitions[transitions.length - 1];
}
