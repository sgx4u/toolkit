import { readDateInput } from "../utils/date-input.util.js";
import { readDateParts, readTimeZoneName } from "../utils/time-zone.util.js";
import type { GetTimeZoneDifferenceArgumentsType } from "./get-time-zone-difference.type.js";

/**
 * Returns how many minutes the first zone is ahead of the second.
 *
 * A negative result means the first zone is behind the second. The
 * difference follows daylight saving, so it can change between winter and
 * summer. When `at` is omitted, the current time is used. A date-only `at`
 * is midnight in the system time zone. A value of `at` that is not a real
 * date, or a zone the runtime cannot use, gives `undefined`. The input is
 * not mutated.
 *
 * @returns Minutes the first zone is ahead of the second, or `undefined`
 * when the call cannot produce a difference.
 * @example
 * getTimeZoneDifference({
 *   firstTimeZone: "Asia/Kolkata",
 *   secondTimeZone: "UTC",
 *   at: "2026-01-01T00:00:00Z",
 * }); // 330
 * getTimeZoneDifference({
 *   firstTimeZone: "UTC",
 *   secondTimeZone: "Asia/Kolkata",
 *   at: "2026-01-01T00:00:00Z",
 * }); // -330
 * getTimeZoneDifference({
 *   firstTimeZone: "America/New_York",
 *   secondTimeZone: "UTC",
 *   at: "2024-01-15T12:00:00Z",
 * }); // -300
 * getTimeZoneDifference({
 *   firstTimeZone: "America/New_York",
 *   secondTimeZone: "UTC",
 *   at: "2024-07-15T12:00:00Z",
 * }); // -240
 * @see {@link getUtcOffset} Reads the offset of one zone.
 * @see {@link isDaylightSavingTime} Reports whether an instant is in daylight saving.
 * @see {@link getNextTimeZoneTransition} Finds the next offset change.
 */
export function getTimeZoneDifference(
    getTimeZoneDifferenceArguments: GetTimeZoneDifferenceArgumentsType,
): number | undefined {
    const { firstTimeZone, secondTimeZone, at } =
        getTimeZoneDifferenceArguments;
    const first = readTimeZoneName({ timeZone: firstTimeZone });
    const second = readTimeZoneName({ timeZone: secondTimeZone });
    if (first === undefined || second === undefined) return undefined;

    const instant = readDateInput({ value: at ?? Date.now() });
    if (instant === undefined) return undefined;

    const epochMilliseconds = instant.getTime();

    return (
        readDateParts({ epochMilliseconds, timeZone: first }).offsetMinutes -
        readDateParts({ epochMilliseconds, timeZone: second }).offsetMinutes
    );
}
