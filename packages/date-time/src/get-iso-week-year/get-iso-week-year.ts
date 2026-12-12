import { readDateInput } from "../utils/date-input.util.js";
import { readDateParts, resolveTimeZone } from "../utils/time-zone.util.js";
import { isoWeekOfDate } from "../utils/week.util.js";
import type { GetIsoWeekYearArgumentsType } from "./get-iso-week-year.type.js";

/**
 * Returns the year the ISO week belongs to.
 *
 * A date in the last days of December can belong to week 1 of the next
 * year, and the first days of January can belong to the previous year.
 *
 * @returns The ISO week-year, or `undefined` when `date` is not usable.
 * @throws {@link RangeError} When `timeZone` is not usable.
 * @example
 * getIsoWeekYear({ date: "2026-01-01T00:00:00Z", timeZone: "UTC" }); // 2026
 */
export function getIsoWeekYear({
    date,
    timeZone,
}: GetIsoWeekYearArgumentsType): number | undefined {
    const zone = resolveTimeZone({ functionName: "getIsoWeekYear", timeZone });
    const instant = readDateInput({
        functionName: "getIsoWeekYear",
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
    }).weekYear;
}
