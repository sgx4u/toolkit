import { createDate } from "../create-date/create-date.js";
import { isArgumentsObject } from "../utils/arguments.util.js";
import { readDateInput } from "../utils/date-input.util.js";
import {
    readDateParts,
    readTimeZoneName,
    resolveTimeZone,
} from "../utils/time-zone.util.js";
import type { DatePartsType } from "../types/time.type.js";
import type { ConvertToTimeZoneArgumentsType } from "./convert-to-time-zone.type.js";

/**
 * Returns the wall-clock fields of a time as they read in a target zone.
 *
 * An instant (`Date`, milliseconds, or an ISO date-time with an offset) is
 * shown in `timeZone`; `fromTimeZone` does not change it. A `YYYY-MM-DD`
 * string is midnight in `fromTimeZone`, and a day that zone skipped whole
 * gives `undefined`. Wall-clock fields are that reading in `fromTimeZone`; a
 * skipped or repeated time follows `disambiguation`, as `createDate` does.
 * The result has the same shape `getDateParts` returns. A value that is not a
 * real date, wall-clock fields that do not exist, an unusable zone on either
 * side, or `"reject"` on a skipped or repeated time gives `undefined`. The
 * input is not mutated.
 *
 * @returns The fields in `timeZone`, or `undefined` when the call cannot produce them.
 * @example
 * convertToTimeZone({
 *     date: { year: 2026, month: 12, day: 20, hour: 10 },
 *     timeZone: "Asia/Kolkata",
 *     fromTimeZone: "America/New_York",
 * })?.hour // 20
 * convertToTimeZone({
 *     date: { year: 2026, month: 12, day: 20, hour: 10 },
 *     timeZone: "Asia/Kolkata",
 *     fromTimeZone: "America/New_York",
 * })?.minute // 30
 * convertToTimeZone({
 *     date: { year: 2026, month: 12, day: 20, hour: 10 },
 *     timeZone: "Asia/Kolkata",
 *     fromTimeZone: "America/New_York",
 * })?.offsetMinutes // 330
 * convertToTimeZone({
 *     date: "2026-12-20T10:00:00Z",
 *     timeZone: "Asia/Kolkata",
 * })?.hour // 15
 * convertToTimeZone({
 *     date: "2026-12-20T10:00:00Z",
 *     timeZone: "Asia/Kolkata",
 * })?.minute // 30
 * @see {@link getDateParts} Reads the wall-clock fields of an instant.
 * @see {@link createDate} Builds an instant from wall-clock fields.
 * @see {@link changeTimeZoneKeepingWallTime} Keeps the clock reading in another zone.
 * @see {@link formatIsoDateTime} Writes an instant with a numeric offset.
 */
export function convertToTimeZone(
    convertToTimeZoneArguments: ConvertToTimeZoneArgumentsType,
): DatePartsType | undefined {
    const {
        date,
        timeZone,
        fromTimeZone,
        disambiguation = "compatible",
    } = convertToTimeZoneArguments;
    const target = readTimeZoneName({ timeZone });
    const source = resolveTimeZone({ timeZone: fromTimeZone });
    if (target === undefined || source === undefined) {
        return undefined;
    }

    const instant = isArgumentsObject(date)
        ? createDate({
              ...date,
              timeZone: source,
              disambiguation,
          })
        : readDateInput({ value: date, timeZone: source });
    if (instant === undefined) return undefined;

    return readDateParts({
        epochMilliseconds: instant.getTime(),
        timeZone: target,
    });
}
