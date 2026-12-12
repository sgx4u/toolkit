import { readDateInput } from "../utils/date-input.util.js";
import { assertOptionalTimeZone } from "../utils/time-zone.util.js";
import type { IsBetweenArgumentsType } from "./is-between.type.js";

/**
 * Reports whether `date` lies between `start` and `end`.
 *
 * Both ends are included unless the matching field is `false`. When
 * `start` is after `end`, no instant is inside the range. A value that is
 * not a real date returns `false`. A date-only string is midnight in
 * `timeZone`.
 *
 * @throws {@link RangeError} When `timeZone` is not usable.
 * @example
 * isBetween({ date: "2024-01-02T00:00:00Z", start: "2024-01-01T00:00:00Z", end: "2024-01-03T00:00:00Z" }); // true
 */
export function isBetween({
    date,
    start,
    end,
    includeStart = true,
    includeEnd = true,
    timeZone,
}: IsBetweenArgumentsType): boolean {
    const zone = assertOptionalTimeZone({
        functionName: "isBetween",
        timeZone,
    });
    const read = (value: unknown) =>
        readDateInput({ functionName: "isBetween", value, timeZone: zone });
    const instant = read(date);
    const startInstant = read(start);
    const endInstant = read(end);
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
