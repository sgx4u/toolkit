import { readDateInput } from "../utils/date-input.util.js";
import {
    adjacentBusinessDayStart,
    resolveBusinessCalendar,
} from "../utils/business.util.js";
import type { GetNextBusinessDayArgumentsType } from "./get-next-business-day.type.js";

/**
 * Returns the start of the next business day.
 *
 * The current day is never returned, even when it is a business day.
 *
 * @returns A new `Date` at the start of that day, or `undefined` when `date` is not usable or the day is outside the range of `Date`.
 * @throws {@link RangeError} When `workingDays` has no weekday, or `workingDays`, `businessHours`, `holidays`, or `timeZone` is invalid.
 * @example
 * getNextBusinessDay({ date: "2026-11-27T15:00:00Z", timeZone: "UTC" })?.toISOString(); // "2026-11-30T00:00:00.000Z"
 */
export function getNextBusinessDay({
    date,
    workingDays,
    businessHours,
    holidays,
    timeZone,
}: GetNextBusinessDayArgumentsType): Date | undefined {
    const resolved = resolveBusinessCalendar({
        functionName: "getNextBusinessDay",
        workingDays,
        businessHours,
        holidays,
        timeZone,
    });
    const instant = readDateInput({
        functionName: "getNextBusinessDay",
        value: date,
        timeZone: resolved.timeZone,
    });
    if (instant === undefined) return undefined;

    const start = adjacentBusinessDayStart({
        functionName: "getNextBusinessDay",
        epochMilliseconds: instant.getTime(),
        direction: 1,
        calendar: resolved,
    });

    return start === undefined ? undefined : new Date(start);
}
