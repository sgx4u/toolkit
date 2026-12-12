import type { TimeZoneTransitionType } from "../types/time-zone.type.js";
import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";
import { readDateInput } from "../utils/date-input.util.js";
import { assertTimeZoneName } from "../utils/time-zone.util.js";
import { transitionsBetween } from "../utils/transition.util.js";
import type { GetPreviousTimeZoneTransitionArgumentsType } from "./get-previous-time-zone-transition.type.js";

const searchWindow = 2 * 365.25 * MILLISECONDS_PER_DAY;

/**
 * Returns the previous offset change, searching up to two years back.
 *
 * @returns The transition, or `undefined` when none occurs within two years or `date` is not a real date.
 * @throws {@link RangeError} When the zone is unknown.
 * @example
 * getPreviousTimeZoneTransition({
 *   date: "2024-03-11T00:00:00Z",
 *   timeZone: "America/New_York",
 * })?.instant.toISOString(); // "2024-03-10T07:00:00.000Z"
 */
export function getPreviousTimeZoneTransition({
    date,
    timeZone,
}: GetPreviousTimeZoneTransitionArgumentsType):
    TimeZoneTransitionType | undefined {
    const zone = assertTimeZoneName({
        functionName: "getPreviousTimeZoneTransition",
        timeZone,
        argumentName: "timeZone",
    });
    const instant = readDateInput({
        functionName: "getPreviousTimeZoneTransition",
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
