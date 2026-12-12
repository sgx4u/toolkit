import { readDateInput } from "../utils/date-input.util.js";
import {
    readDateParts,
    resolveTimeZone,
    resolveWeekStartsOn,
} from "../utils/time-zone.util.js";
import { weekOfMonth } from "../utils/week.util.js";
import type { GetWeekOfMonthArgumentsType } from "./get-week-of-month.type.js";

/**
 * Returns the week of the month, from 1 through 6.
 *
 * The first week is the week that contains day 1, starting on `weekStartsOn`.
 *
 * @returns The week inside that month, or `undefined` when `date` is not usable.
 * @throws {@link RangeError} When `timeZone` or `weekStartsOn` is invalid.
 * @example
 * getWeekOfMonth({ date: "2026-11-26T00:00:00Z", timeZone: "UTC" }); // 5
 */
export function getWeekOfMonth({
    date,
    timeZone,
    weekStartsOn,
}: GetWeekOfMonthArgumentsType): number | undefined {
    const zone = resolveTimeZone({ functionName: "getWeekOfMonth", timeZone });
    const weekStart = resolveWeekStartsOn({
        weekStartsOn: weekStartsOn,
        functionName: "getWeekOfMonth",
    });
    const instant = readDateInput({
        functionName: "getWeekOfMonth",
        value: date,
        timeZone: zone,
    });
    if (instant === undefined) return undefined;

    const parts = readDateParts({
        epochMilliseconds: instant.getTime(),
        timeZone: zone,
    });
    return weekOfMonth({
        year: parts.year,
        month: parts.month,
        day: parts.day,
        weekStartsOn: weekStart,
    });
}
