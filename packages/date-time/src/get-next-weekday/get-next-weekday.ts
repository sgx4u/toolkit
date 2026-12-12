import type { WeekdayType } from "../types/time.type.js";
import { assertIntegerInRange } from "../utils/assert.util.js";
import { readDateInput, dateFromInstant } from "../utils/date-input.util.js";
import { addGregorianDays } from "../utils/gregorian.util.js";
import { readDateParts, resolveTimeZone } from "../utils/time-zone.util.js";
import type { GetNextWeekdayArgumentsType } from "./get-next-weekday.type.js";
import { startOfCivilDay } from "../utils/wall-time.util.js";

/**
 * Returns the start of the next day that falls on `weekday`.
 *
 * @returns A new `Date` at the start of that day in the zone, or `undefined` when `date` is not usable.
 * @throws {@link RangeError} When `weekday` is outside 1 through 7 or `timeZone` is invalid.
 * @example
 * getNextWeekday({
 *   date: "2026-11-26T15:00:00Z",
 *   weekday: 1,
 *   timeZone: "UTC",
 * })?.toISOString(); // "2026-11-30T00:00:00.000Z"
 */
export function getNextWeekday(
    getNextWeekdayArguments: GetNextWeekdayArgumentsType,
): Date | undefined {
    return stepToWeekday({
        weekdayArguments: getNextWeekdayArguments,
        direction: 1,
        functionName: "getNextWeekday",
    });
}

/**
 * @param direction - `1` moves forward and `-1` moves backward.
 * @returns The start of the chosen day, or `undefined` when `date` is not usable.
 */
export function stepToWeekday({
    weekdayArguments,
    direction,
    functionName,
}: {
    functionName: string;
    weekdayArguments: GetNextWeekdayArgumentsType;
    direction: 1 | -1;
}): Date | undefined {
    const checkedWeekday = assertIntegerInRange({
        functionName,
        value: weekdayArguments.weekday,
        argumentName: "weekday",
        minimum: 1,
        maximum: 7,
    }) as WeekdayType;
    const timeZone = resolveTimeZone({
        functionName,
        timeZone: weekdayArguments.timeZone,
    });
    const instant = readDateInput({
        functionName,
        value: weekdayArguments.date,
        timeZone,
    });
    if (instant === undefined) return undefined;

    const parts = readDateParts({
        epochMilliseconds: instant.getTime(),
        timeZone,
    });
    let distance =
        direction === 1
            ? (checkedWeekday - parts.weekday + 7) % 7
            : (parts.weekday - checkedWeekday + 7) % 7;
    if (distance === 0 && weekdayArguments.includeCurrentDay !== true) {
        distance = 7;
    }

    const target = addGregorianDays({
        year: parts.year,
        month: parts.month,
        day: parts.day,
        dayCount: direction * distance,
    });
    return dateFromInstant(startOfCivilDay({ date: target, timeZone }));
}
