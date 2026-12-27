import { isArgumentsObject } from "../utils/arguments.util.js";
import { readDateInput } from "../utils/date-input.util.js";
import {
    instantFromWallTime,
    offsetMillisecondsAt,
    readDateParts,
    resolveTimeZone,
} from "../utils/time-zone.util.js";
import type { IsDaylightSavingTimeArgumentsType } from "./is-daylight-saving-time.type.js";

/**
 * Reports whether an instant is in daylight saving time.
 *
 * The call takes the date itself or one arguments object. Daylight saving
 * means the offset is greater than the smaller of the offsets on 1 January
 * and 1 July of that year in the zone. A zone that does not change offset,
 * including UTC, returns `false`. When `timeZone` is omitted, the system
 * time zone is used. A date-only string is midnight in that zone. A value
 * that is not a real date, or a zone the runtime cannot use, returns
 * `false`. In a year when a zone changes its standard offset for good, the
 * answer can be wrong. The input is not mutated.
 *
 * @example
 * isDaylightSavingTime({
 *   date: "2026-01-15T00:00:00Z",
 *   timeZone: "America/New_York",
 * }); // false
 * isDaylightSavingTime({
 *   date: "2026-07-15T00:00:00Z",
 *   timeZone: "America/New_York",
 * }); // true
 * isDaylightSavingTime({ date: "2026-07-15T00:00:00Z", timeZone: "UTC" }); // false
 * @see {@link getUtcOffset} Reads the offset at an instant.
 * @see {@link getWallTimeStatus} Reports whether a wall time is skipped or repeated.
 * @see {@link getNextTimeZoneTransition} Finds the next offset change.
 * @see {@link getTimeZoneDifference} Returns how many minutes the first zone is ahead of the second.
 */
export function isDaylightSavingTime(
    input:
        | IsDaylightSavingTimeArgumentsType["date"]
        | IsDaylightSavingTimeArgumentsType,
): boolean {
    const { date, timeZone }: IsDaylightSavingTimeArgumentsType =
        isArgumentsObject(input) ? input : { date: input };

    const zone = resolveTimeZone({ timeZone });
    if (zone === undefined) return false;

    const instant = readDateInput({
        value: date,
        timeZone: zone,
    });
    if (instant === undefined) return false;

    const epochMilliseconds = instant.getTime();
    const { year, offsetMinutes } = readDateParts({
        epochMilliseconds,
        timeZone: zone,
    });
    const january = offsetOnFirstOf({ year, month: 1, timeZone: zone });
    const july = offsetOnFirstOf({ year, month: 7, timeZone: zone });
    const standard = Math.min(january, july);

    return offsetMinutes > standard / 60_000;
}

/** The zone offset at noon on the first of `month` in `year`. */
function offsetOnFirstOf({
    year,
    month,
    timeZone,
}: {
    year: number;
    month: number;
    timeZone: string;
}): number {
    const epochMilliseconds = instantFromWallTime({
        parts: {
            year,
            month,
            day: 1,
            hour: 12,
            minute: 0,
            second: 0,
            millisecond: 0,
        },
        timeZone,
        disambiguation: "compatible",
    }) as number;

    return offsetMillisecondsAt({ epochMilliseconds, timeZone });
}
