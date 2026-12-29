import type { TimeZoneTransitionType } from "../types/time-zone.type.js";
import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";
import { readDateInput } from "../utils/date-input.util.js";
import { readTimeZoneName } from "../utils/time-zone.util.js";
import { transitionsBetween } from "../utils/transition.util.js";
import type { GetNextTimeZoneTransitionArgumentsType } from "./get-next-time-zone-transition.type.js";

const searchWindow = /* @__PURE__ */ (() =>
    2 * 365.25 * MILLISECONDS_PER_DAY)();

/**
 * Returns the next offset change, searching up to two years ahead.
 *
 * A transition at the exact instant is not returned. The search looks at
 * most two years ahead, counted as `2 * 365.25` days, and gives
 * `undefined` when the offset does not change in that window, which
 * includes every fixed offset. A date-only string is midnight in the named
 * zone. A date that is not a real date, or a zone the runtime cannot use,
 * gives `undefined`. The returned `instant` is a `Date` that does not
 * share an object with the input, and the input is not mutated.
 *
 * @returns The transition, or `undefined` when none occurs within two
 * years or the call cannot produce one.
 * @example
 * getNextTimeZoneTransition({
 *   date: "2024-03-10T00:00:00Z",
 *   timeZone: "America/New_York",
 * })?.instant.toISOString(); // "2024-03-10T07:00:00.000Z"
 * getNextTimeZoneTransition({
 *   date: "2024-03-10T07:00:00Z",
 *   timeZone: "America/New_York",
 * })?.instant.toISOString(); // "2024-11-03T06:00:00.000Z"
 * getNextTimeZoneTransition({ date: "2024-03-10T00:00:00Z", timeZone: "UTC" }); // undefined
 * @see {@link getPreviousTimeZoneTransition} Finds the previous offset change.
 * @see {@link getTimeZoneTransitions} Lists every offset change in an interval.
 * @see {@link isDaylightSavingTime} Reports whether an instant is in daylight saving.
 * @see {@link getTimeZoneDifference} Returns how many minutes the first zone is ahead of the second.
 * @see {@link getWallTimeStatus} Reports whether a wall time exists once, never, or twice.
 */
export function getNextTimeZoneTransition(
    getNextTimeZoneTransitionArguments: GetNextTimeZoneTransitionArgumentsType,
): TimeZoneTransitionType | undefined {
    const { date, timeZone } = getNextTimeZoneTransitionArguments;
    const zone = readTimeZoneName({ timeZone });
    if (zone === undefined) return undefined;

    const instant = readDateInput({
        value: date,
        timeZone: zone,
    });
    if (instant === undefined) return undefined;

    const start = instant.getTime();

    return transitionsBetween({
        start: start + 1,
        end: start + searchWindow,
        timeZone: zone,
        limit: 1,
    })[0];
}
