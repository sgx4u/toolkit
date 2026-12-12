import { assertIntegerInRange } from "../utils/assert.util.js";
import { readDateInput } from "../utils/date-input.util.js";
import {
    readDateParts,
    resolveTimeZone,
    resolveWeekStartsOn,
} from "../utils/time-zone.util.js";
import { weekOfDate } from "../utils/week.util.js";
import type { GetWeekOfYearArgumentsType } from "./get-week-of-year.type.js";

/**
 * Returns a locale-style week number.
 *
 * Week 1 is the first week, starting on `weekStartsOn`, that contains at
 * least `minimumDaysInFirstWeek` days of the year. Monday and `4` match
 * the ISO week.
 *
 * @returns The week number, or `undefined` when `date` is not usable.
 * @throws {@link RangeError} When `minimumDaysInFirstWeek` is outside 1 through 7, or `weekStartsOn` or `timeZone` is invalid.
 * @example
 * getWeekOfYear({
 *   date: "2026-01-01T00:00:00Z",
 *   timeZone: "UTC",
 *   weekStartsOn: 1,
 *   minimumDaysInFirstWeek: 4,
 * }); // 1
 */
export function getWeekOfYear({
    date,
    timeZone,
    weekStartsOn,
    minimumDaysInFirstWeek,
}: GetWeekOfYearArgumentsType): number | undefined {
    const minimumDays = assertIntegerInRange({
        functionName: "getWeekOfYear",
        value: minimumDaysInFirstWeek ?? 1,
        argumentName: "minimumDaysInFirstWeek",
        minimum: 1,
        maximum: 7,
    });
    const zone = resolveTimeZone({ functionName: "getWeekOfYear", timeZone });
    const weekStart = resolveWeekStartsOn({
        weekStartsOn: weekStartsOn,
        functionName: "getWeekOfYear",
    });
    const instant = readDateInput({
        functionName: "getWeekOfYear",
        value: date,
        timeZone: zone,
    });
    if (instant === undefined) return undefined;

    const parts = readDateParts({
        epochMilliseconds: instant.getTime(),
        timeZone: zone,
    });
    return weekOfDate({
        year: parts.year,
        month: parts.month,
        day: parts.day,
        weekStartsOn: weekStart,
        minimumDaysInFirstWeek: minimumDays,
    }).week;
}
