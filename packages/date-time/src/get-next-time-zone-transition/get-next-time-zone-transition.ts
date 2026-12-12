import type { TimeZoneTransitionType } from "../types/time-zone.type.js";
import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";
import { readDateInput } from "../utils/date-input.util.js";
import { assertTimeZoneName } from "../utils/time-zone.util.js";
import { transitionsBetween } from "../utils/transition.util.js";
import type { GetNextTimeZoneTransitionArgumentsType } from "./get-next-time-zone-transition.type.js";

const searchWindow = 2 * 365.25 * MILLISECONDS_PER_DAY;

/**
 * Returns the next offset change, searching up to two years ahead.
 *
 * @returns The transition, or `undefined` when none occurs within two years or `date` is not a real date.
 * @throws {@link RangeError} When the zone is unknown.
 * @example
 * getNextTimeZoneTransition({
 *   date: "2024-03-10T00:00:00Z",
 *   timeZone: "America/New_York",
 * })?.instant.toISOString(); // "2024-03-10T07:00:00.000Z"
 */
export function getNextTimeZoneTransition({
    date,
    timeZone,
}: GetNextTimeZoneTransitionArgumentsType): TimeZoneTransitionType | undefined {
    const zone = assertTimeZoneName({
        functionName: "getNextTimeZoneTransition",
        timeZone,
        argumentName: "timeZone",
    });
    const instant = readDateInput({
        functionName: "getNextTimeZoneTransition",
        value: date,
        timeZone: zone,
    });
    if (instant === undefined) return undefined;

    const start = instant.getTime();
    return transitionsBetween({
        start: start + 1,
        end: start + searchWindow,
        timeZone: zone,
    })[0];
}
