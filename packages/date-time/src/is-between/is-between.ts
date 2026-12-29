import { readDateInput } from "../utils/date-input.util.js";
import { isUsableTimeZoneOption } from "../utils/time-zone.util.js";
import type { IsBetweenArgumentsType } from "./is-between.type.js";

/**
 * Reports whether `date` lies between `start` and `end`.
 *
 * Both ends are included unless the matching field is `false`. When
 * `start` is after `end`, no instant is inside the range. A value that is
 * not a real date, or an unusable `timeZone` returns `false`. A
 * date-only string is midnight in `timeZone`. The inputs are not mutated.
 *
 * @example
 * isBetween({ date: "2024-01-02T00:00:00Z", start: "2024-01-01T00:00:00Z", end: "2024-01-03T00:00:00Z" }) // true
 * isBetween({ date: "2024-01-01T00:00:00Z", start: "2024-01-01T00:00:00Z", end: "2024-01-03T00:00:00Z", includeStart: false }) // false
 * isBetween({ date: "2024-01-02T00:00:00Z", start: "2024-01-03T00:00:00Z", end: "2024-01-01T00:00:00Z" }) // false
 * @see {@link isWithinInterval} Tests a half-open interval.
 * @see {@link clampDate} Limits a date to an inclusive range.
 */
export function isBetween(isBetweenArguments: IsBetweenArgumentsType): boolean {
    const {
        date,
        start,
        end,
        includeStart = true,
        includeEnd = true,
        timeZone,
    } = isBetweenArguments;
    if (!isUsableTimeZoneOption(timeZone)) return false;

    const instant = readDateInput({ value: date, timeZone });
    const startInstant = readDateInput({ value: start, timeZone });
    const endInstant = readDateInput({ value: end, timeZone });
    if (
        instant === undefined ||
        startInstant === undefined ||
        endInstant === undefined
    ) {
        return false;
    }

    const instantTime = instant.getTime();
    const startTime = startInstant.getTime();
    const endTime = endInstant.getTime();
    const afterStart = includeStart
        ? instantTime >= startTime
        : instantTime > startTime;
    const beforeEnd = includeEnd
        ? instantTime <= endTime
        : instantTime < endTime;

    return afterStart && beforeEnd;
}
