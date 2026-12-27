import { isArgumentsObject } from "../utils/arguments.util.js";
import { dateFromInstant } from "../utils/date-input.util.js";
import {
    instantFromWallTime,
    resolveTimeZone,
} from "../utils/time-zone.util.js";
import { readValidatedParts } from "../utils/validated-parts.util.js";
import type { CreateDateArgumentsType } from "./create-date.type.js";

/**
 * Builds the instant for wall-clock fields in a time zone.
 *
 * The call takes the year itself or one arguments object; an argument that
 * is an object is the arguments object. Omitted fields use their minimum:
 * month `1`, day `1`, and time `0`. The day must exist; this function does
 * not move it into the next month. A skipped or repeated time follows
 * `disambiguation`. Invalid or out-of-range parts, a day that does not
 * exist, an unusable zone or option, `"reject"` on a gap or overlap, or a
 * result outside the range of `Date` gives `undefined`.
 *
 * @decision A day the zone skipped whole follows `disambiguation` like a skipped hour and is not `undefined`, because the day is given as fields and not as a written date.
 * @example
 * createDate({ year: 2026, month: 11, day: 26, hour: 9, timeZone: "Asia/Kolkata" })?.toISOString() // "2026-11-26T03:30:00.000Z"
 * createDate({ year: 2026, timeZone: "UTC" })?.toISOString() // "2026-01-01T00:00:00.000Z"
 * createDate({ year: 2024, month: 2, day: 30, timeZone: "UTC" }) // undefined
 * @see {@link getDateParts} Reads the fields back.
 * @see {@link toDate} Accepts a string or timestamp.
 * @see {@link setDateParts} Replaces some wall-clock fields of an instant.
 * @see {@link convertToTimeZone} Shows a time as wall-clock fields in another zone.
 * @see {@link changeTimeZoneKeepingWallTime} Keeps the clock reading and moves it into another time zone.
 */
export function createDate(
    input: number | CreateDateArgumentsType,
): Date | undefined {
    const {
        year,
        month,
        day,
        hour,
        minute,
        second,
        millisecond,
        timeZone,
        disambiguation = "compatible",
    }: CreateDateArgumentsType = isArgumentsObject(input)
        ? input
        : { year: input };

    const completed = readValidatedParts({
        year,
        month,
        day,
        hour,
        minute,
        second,
        millisecond,
    });
    const zone = resolveTimeZone({ timeZone });
    if (completed === undefined || zone === undefined) {
        return undefined;
    }

    const instant = instantFromWallTime({
        parts: completed,
        timeZone: zone,
        disambiguation,
    });
    if (instant === undefined) return undefined;

    return dateFromInstant(instant);
}
