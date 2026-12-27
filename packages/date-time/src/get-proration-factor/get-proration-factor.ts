import { calendarBoundariesBetween } from "../utils/arithmetic.util.js";
import { readDateInput } from "../utils/date-input.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { GetProrationFactorArgumentsType } from "./get-proration-factor.type.js";

/**
 * Returns how much of a billing period has passed at `date`, from 0 to 1.
 *
 * `period` is a half-open interval, as `getBillingPeriod` returns it. A date
 * before `period.start` gives `0`. A date at or after `period.end` gives `1`.
 * `by: "time"` divides the elapsed milliseconds. `by: "day"` counts whole
 * calendar days in `timeZone`: the day of `date` does not count as used, so
 * the factor is `0` until the next calendar day starts. The used day count is
 * `differenceInCalendarUnit` from `period.start` to `date`. The total is one
 * more than `differenceInCalendarUnit` from `period.start` to the last
 * millisecond of the period, so a period that ends at midnight has as many
 * days as that difference to `period.end`. An empty or reversed period, or an
 * unusable date or zone gives `undefined`. The inputs are not mutated.
 *
 * @returns A number from 0 to 1, or `undefined` when the call has no usable answer.
 * @example
 * getProrationFactor({
 *     period: { start: "2026-01-01T00:00:00Z", end: "2026-02-01T00:00:00Z" },
 *     date: "2026-01-16T12:00:00Z",
 *     timeZone: "UTC",
 * }) // 0.5
 * @example
 * getProrationFactor({
 *     period: { start: "2026-01-01T00:00:00Z", end: "2026-02-01T00:00:00Z" },
 *     date: "2026-01-16T12:00:00Z",
 *     by: "day",
 *     timeZone: "UTC",
 * }) // 0.4838709677419355
 * @see {@link getBillingPeriod} Returns the period this factor measures.
 * @see {@link differenceInCalendarUnit} Counts the calendar days used by `"day"`.
 * @see {@link isWithinInterval} Tests whether a date is inside the period.
 */
export function getProrationFactor(
    getProrationFactorArguments: GetProrationFactorArgumentsType,
): number | undefined {
    const { period, date, by = "time", timeZone } = getProrationFactorArguments;

    const zone = resolveTimeZone({ timeZone });
    if (zone === undefined) return undefined;

    const start = readDateInput({ value: period.start, timeZone: zone });
    const end = readDateInput({ value: period.end, timeZone: zone });
    const instant = readDateInput({ value: date, timeZone: zone });
    if (start === undefined || end === undefined || instant === undefined) {
        return undefined;
    }

    const startTime = start.getTime();
    const endTime = end.getTime();
    if (endTime <= startTime) return undefined;

    const dateTime = instant.getTime();
    if (dateTime < startTime) return 0;
    if (dateTime >= endTime) return 1;

    if (by === "time") {
        return (dateTime - startTime) / (endTime - startTime);
    }

    return dayProrationFactor({
        startTime,
        endTime,
        dateTime,
        timeZone: zone,
    });
}

/** The share of whole calendar days that have finished before `date`. */
function dayProrationFactor({
    startTime,
    endTime,
    dateTime,
    timeZone,
}: {
    startTime: number;
    endTime: number;
    dateTime: number;
    timeZone: string;
}): number {
    const usedDays = calendarBoundariesBetween({
        laterEpoch: dateTime,
        earlierEpoch: startTime,
        unit: "day",
        timeZone,
        weekStartsOn: 1,
    });
    const totalDays =
        calendarBoundariesBetween({
            laterEpoch: endTime - 1,
            earlierEpoch: startTime,
            unit: "day",
            timeZone,
            weekStartsOn: 1,
        }) + 1;

    return usedDays / totalDays;
}
