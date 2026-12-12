import { readValidatedParts } from "../utils/validated-parts.util.js";
import {
    instantFromWallTime,
    resolveDisambiguation,
    resolveTimeZone,
} from "../utils/time-zone.util.js";
import type { CreateDateArgumentsType } from "./create-date.type.js";
import { dateFromInstant } from "../utils/date-input.util.js";

/**
 * Builds the instant for wall-clock fields in a time zone.
 *
 * Omitted fields use their minimum: month `1`, day `1`, and time `0`.
 * The day must exist; this function does not move it into the next month.
 * A skipped or repeated time follows `disambiguation`.
 *
 * @returns A new `Date` at that instant, or `undefined` when the parts are not usable.
 * @throws {@link RangeError} When `timeZone` is unusable, `disambiguation` is not a known mode, or `"reject"` hits a gap or overlap.
 * @example
 * createDate({
 *   year: 2026,
 *   month: 11,
 *   day: 26,
 *   hour: 9,
 *   timeZone: "Asia/Kolkata",
 * })?.toISOString(); // "2026-11-26T03:30:00.000Z"
 */
export function createDate({
    year,
    month,
    day,
    hour,
    minute,
    second,
    millisecond,
    timeZone,
    disambiguation,
}: CreateDateArgumentsType): Date | undefined {
    const completed = readValidatedParts({
        year,
        month,
        day,
        hour,
        minute,
        second,
        millisecond,
    });
    const zone = resolveTimeZone({ functionName: "createDate", timeZone });
    const resolvedDisambiguation = resolveDisambiguation({
        value: disambiguation,
        functionName: "createDate",
    });

    if (completed === undefined) return undefined;

    return dateFromInstant(
        instantFromWallTime({
            functionName: "createDate",
            parts: completed,
            timeZone: zone,
            disambiguation: resolvedDisambiguation,
        }),
    );
}
