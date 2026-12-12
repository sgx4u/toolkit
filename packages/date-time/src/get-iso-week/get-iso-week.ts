import { readDateInput } from "../utils/date-input.util.js";
import { readDateParts, resolveTimeZone } from "../utils/time-zone.util.js";
import { isoWeekOfDate } from "../utils/week.util.js";
import type { GetIsoWeekArgumentsType } from "./get-iso-week.type.js";

/**
 * Returns the ISO 8601 week number, from 1 through 53.
 *
 * @returns The ISO week of the wall-clock date, or `undefined` when `date` is not usable.
 * @throws {@link RangeError} When `timeZone` is not usable.
 * @example
 * getIsoWeek({ date: "2026-01-01T00:00:00Z", timeZone: "UTC" }); // 1
 */
export function getIsoWeek({
    date,
    timeZone,
}: GetIsoWeekArgumentsType): number | undefined {
    const zone = resolveTimeZone({ functionName: "getIsoWeek", timeZone });
    const instant = readDateInput({
        functionName: "getIsoWeek",
        value: date,
        timeZone: zone,
    });
    if (instant === undefined) return undefined;

    const parts = readDateParts({
        epochMilliseconds: instant.getTime(),
        timeZone: zone,
    });
    return isoWeekOfDate({
        year: parts.year,
        month: parts.month,
        day: parts.day,
    }).week;
}
