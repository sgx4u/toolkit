import { readDateInput } from "../utils/date-input.util.js";
import { assertTimeZoneName, readDateParts } from "../utils/time-zone.util.js";
import type { GetUTCOffsetArgumentsType } from "./get-utc-offset.type.js";

/**
 * Returns the offset from UTC, in minutes, for an instant in a zone.
 *
 * The value may include a fraction when the historical offset is not a
 * whole minute. Positive means the zone is ahead of UTC.
 *
 * @returns Minutes east of UTC, or `undefined` when `date` is not usable.
 * @throws {@link RangeError} When `timeZone` is not usable.
 * @example
 * getUTCOffset({ date: "2024-06-15T12:00:00Z", timeZone: "Asia/Kolkata" }); // 330
 */
export function getUTCOffset({
    date,
    timeZone,
}: GetUTCOffsetArgumentsType): number | undefined {
    const zone = assertTimeZoneName({
        functionName: "getUTCOffset",
        timeZone,
        argumentName: "timeZone",
    });
    const instant = readDateInput({
        functionName: "getUTCOffset",
        value: date,
        timeZone: zone,
    });
    if (instant === undefined) return undefined;

    return readDateParts({
        epochMilliseconds: instant.getTime(),
        timeZone: zone,
    }).offsetMinutes;
}
