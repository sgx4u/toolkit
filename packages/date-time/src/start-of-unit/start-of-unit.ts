import { startOfInstant } from "../utils/arithmetic.util.js";
import { dateFromInstant, readDateInput } from "../utils/date-input.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { StartOfUnitArgumentsType } from "./start-of-unit.type.js";

/**
 * Returns the first millisecond of the unit that contains a date.
 *
 * `unit` is a time unit or `"decade"`. `weekStartsOn` applies to `"week"`. A
 * boundary that daylight saving skips moves forward to the first instant that
 * exists: midnight on 2024-09-08 does not exist in `America/Santiago`, so the
 * start of that day is `2024-09-08T04:00:00.000Z`. A day, week, month,
 * quarter, year, or decade that begins at a midnight that repeats starts at
 * the first occurrence. An hour, minute, or second inside a repeated hour
 * starts at the occurrence the instant is in. A date that is not a real date,
 * or an unusable zone, gives `undefined`. The input is not mutated, and the
 * result is a new `Date`.
 *
 * @example
 * startOfUnit({ date: "2026-11-26T15:45:00Z", unit: "day", timeZone: "UTC" })?.toISOString() // "2026-11-26T00:00:00.000Z"
 * startOfUnit({ date: "2026-11-26T00:00:00Z", unit: "decade", timeZone: "UTC" })?.toISOString() // "2020-01-01T00:00:00.000Z"
 * startOfUnit({ date: "2024-09-08T12:00:00Z", unit: "day", timeZone: "America/Santiago" })?.toISOString() // "2024-09-08T04:00:00.000Z"
 * @see {@link endOfUnit} Returns the last millisecond of the same unit.
 * @see {@link isSameUnit} Reports whether two dates fall in the same unit.
 * @see {@link roundToUnit} Rounds a date to a unit increment.
 * @see {@link differenceInCalendarUnit} Counts calendar boundaries crossed between two dates.
 * @see {@link removeDuplicateDates} Returns the first date of each unit, in input order.
 * @see {@link getDateStreak} Returns the start of each streak day.
 * @see {@link bucketDatesByUnit} Groups dates into consecutive buckets of a unit.
 */
export function startOfUnit(
    startOfUnitArguments: StartOfUnitArgumentsType,
): Date | undefined {
    const { date, unit, timeZone, weekStartsOn = 1 } = startOfUnitArguments;
    const zone = resolveTimeZone({ timeZone });
    if (zone === undefined) return undefined;

    const resolved = readDateInput({
        value: date,
        timeZone: zone,
    });
    if (resolved === undefined) return undefined;

    return dateFromInstant(
        startOfInstant({
            epochMilliseconds: resolved.getTime(),
            unit,
            timeZone: zone,
            weekStartsOn,
        }),
    );
}
