import { readDateInput } from "../utils/date-input.util.js";
import type { ClampDateArgumentsType } from "./clamp-date.type.js";
import { assertOptionalTimeZone } from "../utils/time-zone.util.js";

/**
 * Limits a date to an inclusive range.
 *
 * @returns A new `Date` inside the range, or `undefined` when any value is not a real date or `start` is after `end`. The inputs are not mutated.
 * @throws {@link RangeError} When `timeZone` is not usable.
 * @example
 * clampDate({
 *   date: "2024-01-10T00:00:00Z",
 *   start: "2024-01-01T00:00:00Z",
 *   end: "2024-01-05T00:00:00Z",
 * })?.toISOString(); // "2024-01-05T00:00:00.000Z"
 */
export function clampDate({
    date,
    start,
    end,
    timeZone,
}: ClampDateArgumentsType): Date | undefined {
    const zone = assertOptionalTimeZone({
        functionName: "clampDate",
        timeZone,
    });
    const instant = readDateInput({
        functionName: "clampDate",
        value: date,
        timeZone: zone,
    });
    const startDate = readDateInput({
        functionName: "clampDate",
        value: start,
        timeZone: zone,
    });
    const endDate = readDateInput({
        functionName: "clampDate",
        value: end,
        timeZone: zone,
    });
    if (
        instant === undefined ||
        startDate === undefined ||
        endDate === undefined
    ) {
        return undefined;
    }

    if (startDate.getTime() > endDate.getTime()) return undefined;
    if (instant.getTime() < startDate.getTime()) return startDate;
    if (instant.getTime() > endDate.getTime()) return endDate;

    return instant;
}
