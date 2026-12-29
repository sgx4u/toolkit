import { startOfInstant } from "../utils/arithmetic.util.js";
import { readDateInput } from "../utils/date-input.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { IsSameUnitArgumentsType } from "./is-same-unit.type.js";

/**
 * Reports whether two dates fall in the same unit in a time zone.
 *
 * A week uses `weekStartsOn`, which defaults to Monday. The comparison is the
 * start of that unit, so a daylight-saving day still counts as one day. A
 * value that is not a real date, or an unusable zone, returns `false`. The
 * inputs are not mutated.
 *
 * @example
 * isSameUnit({ first: "2024-06-15T23:00:00Z", second: "2024-06-16T02:00:00Z", unit: "day", timeZone: "Asia/Kolkata" }) // true
 * isSameUnit({ first: "2024-06-15T23:00:00Z", second: "2024-06-16T02:00:00Z", unit: "day", timeZone: "UTC" }) // false
 * isSameUnit({ first: "2026-11-23T00:00:00Z", second: "2026-11-29T00:00:00Z", unit: "week", timeZone: "UTC" }) // true
 * @see {@link getWeekOfYear} Reads the week number of a date.
 * @see {@link isToday} Reports whether a date falls on today's calendar day.
 * @see {@link getDateParts} Reads the wall-clock fields of an instant.
 * @see {@link getMillisecondsUntilNextUnit} Returns the delay until the next unit boundary.
 * @see {@link removeDuplicateDates} Returns the first date of each unit, in input order.
 * @see {@link startOfUnit} Returns the first millisecond of the unit that contains a date.
 * @see {@link bucketDatesByUnit} Groups dates into consecutive buckets of a unit.
 */
export function isSameUnit(
    isSameUnitArguments: IsSameUnitArgumentsType,
): boolean {
    const {
        first,
        second,
        unit,
        timeZone,
        weekStartsOn = 1,
    } = isSameUnitArguments;
    const zone = resolveTimeZone({ timeZone });
    if (zone === undefined) return false;

    const firstInstant = readDateInput({
        value: first,
        timeZone: zone,
    });
    const secondInstant = readDateInput({
        value: second,
        timeZone: zone,
    });
    if (firstInstant === undefined || secondInstant === undefined) return false;

    const firstStart = startOfInstant({
        epochMilliseconds: firstInstant.getTime(),
        unit,
        timeZone: zone,
        weekStartsOn,
    });
    const secondStart = startOfInstant({
        epochMilliseconds: secondInstant.getTime(),
        unit,
        timeZone: zone,
        weekStartsOn,
    });

    return firstStart === secondStart;
}
