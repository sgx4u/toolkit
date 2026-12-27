import { readDateInput } from "../utils/date-input.util.js";
import { readDateParts, readTimeZoneName } from "../utils/time-zone.util.js";
import type { GetUtcOffsetArgumentsType } from "./get-utc-offset.type.js";

/**
 * Returns the offset from UTC, in minutes, for an instant in a zone.
 *
 * Positive means the zone is ahead of UTC. The value can include a
 * fraction when a historical offset is not a whole minute. Daylight saving
 * changes the offset for the same zone. A date-only string is midnight in
 * the named zone. A zero offset is a plain `0`, never `-0`. A value of
 * `date` that is not a real date, or a zone the runtime cannot use, gives
 * `undefined`. The input is not mutated.
 *
 * @returns Minutes east of UTC, or `undefined` when the call cannot
 * produce an offset.
 * @example
 * getUtcOffset({ date: "2024-06-15T12:00:00Z", timeZone: "Asia/Kolkata" }); // 330
 * getUtcOffset({ date: "2024-01-15T12:00:00Z", timeZone: "America/New_York" }); // -300
 * getUtcOffset({ date: "2024-07-15T12:00:00Z", timeZone: "America/New_York" }); // -240
 * getUtcOffset({ date: "2024-06-15T12:00:00Z", timeZone: "UTC" }); // 0
 * @see {@link getTimeZoneDifference} Compares two zones at an instant.
 * @see {@link isDaylightSavingTime} Reports whether an instant is in daylight saving.
 * @see {@link getDateParts} Reads the wall-clock fields, including the offset.
 * @see {@link changeTimeZoneKeepingWallTime} Keeps the clock reading and moves it into another time zone.
 * @see {@link formatTimeZoneName} Returns the localized name of a time zone at an instant.
 * @see {@link formatUtcOffset} Formats a UTC offset in minutes.
 * @see {@link getPreviousTimeZoneTransition} Returns the previous offset change, searching up to two years back.
 * @see {@link getTimeOfDay} Returns the wall-clock time of a date in a zone.
 * @see {@link isValidTimeZone} Reports whether `timeZone` is a zone this runtime can use.
 * @see {@link parseUtcOffset} Parses a UTC offset into minutes.
 */
export function getUtcOffset(
    getUtcOffsetArguments: GetUtcOffsetArgumentsType,
): number | undefined {
    const { date, timeZone } = getUtcOffsetArguments;
    const zone = readTimeZoneName({ timeZone });
    if (zone === undefined) return undefined;

    const instant = readDateInput({
        value: date,
        timeZone: zone,
    });
    if (instant === undefined) return undefined;

    return readDateParts({
        epochMilliseconds: instant.getTime(),
        timeZone: zone,
    }).offsetMinutes;
}
