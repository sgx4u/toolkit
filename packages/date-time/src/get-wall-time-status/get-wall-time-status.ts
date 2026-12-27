import type { WallTimeStatusType } from "../types/time-zone.type.js";
import { dateFromInstant } from "../utils/date-input.util.js";
import {
    findWallTimeInstants,
    readTimeZoneName,
} from "../utils/time-zone.util.js";
import { readValidatedParts } from "../utils/validated-parts.util.js";
import type { GetWallTimeStatusArgumentsType } from "./get-wall-time-status.type.js";

/**
 * Reports whether a wall time exists once, never, or twice.
 *
 * `"skipped"` is a spring-forward gap, `"repeated"` is a fall-back
 * overlap, and `"valid"` exists once. Omitted clock fields default to 0,
 * and an omitted month or day defaults to 1. Parts that are not a real
 * calendar day and time, or that fall outside the range of `Date`, give
 * `undefined`. A fixed offset never skips or repeats a time, so a real
 * wall time in that zone is `"valid"`. A zone the runtime cannot use gives
 * `undefined`. The input is not mutated.
 *
 * @returns `"valid"`, `"skipped"`, or `"repeated"`, or `undefined` when
 * `parts` is not a real calendar day and time that `Date` can store.
 * @example
 * getWallTimeStatus({
 *   parts: { year: 2024, month: 3, day: 10, hour: 2, minute: 30 },
 *   timeZone: "America/New_York",
 * }); // "skipped"
 * getWallTimeStatus({
 *   parts: { year: 2024, month: 11, day: 3, hour: 1, minute: 30 },
 *   timeZone: "America/New_York",
 * }); // "repeated"
 * getWallTimeStatus({
 *   parts: { year: 2024, month: 6, day: 15, hour: 12 },
 *   timeZone: "America/New_York",
 * }); // "valid"
 * @see {@link getDateParts} Reads the wall-clock fields of an instant.
 * @see {@link getNextTimeZoneTransition} Finds the next offset change.
 * @see {@link isDaylightSavingTime} Reports whether an instant is in daylight saving.
 * @see {@link getTimeZoneTransitions} Returns every offset change inside an interval.
 */
export function getWallTimeStatus(
    getWallTimeStatusArguments: GetWallTimeStatusArgumentsType,
): WallTimeStatusType | undefined {
    const { parts, timeZone } = getWallTimeStatusArguments;
    const zone = readTimeZoneName({ timeZone });
    if (zone === undefined) return undefined;

    const complete = readValidatedParts(parts);
    if (complete === undefined) return undefined;

    const { matches, candidates } = findWallTimeInstants({
        parts: complete,
        timeZone: zone,
    });
    if (candidates.every((instant) => dateFromInstant(instant) === undefined)) {
        return undefined;
    }

    if (matches.length === 0) return "skipped";

    return matches.length > 1 ? "repeated" : "valid";
}
