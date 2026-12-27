import { endOfInstant } from "../utils/arithmetic.util.js";
import { dateFromInstant, readDateInput } from "../utils/date-input.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { EndOfUnitArgumentsType } from "./end-of-unit.type.js";

/**
 * Returns the last millisecond of the unit that contains a date.
 *
 * The result is one millisecond before the next unit starts. `unit` may be a
 * time unit or `"decade"`. The end is wall time in the zone, so the length of
 * the unit in elapsed milliseconds changes across a daylight-saving
 * transition. February's end is the 28th, or the 29th in a leap year. A day
 * that begins late because daylight saving skipped its midnight still ends
 * one millisecond before the next midnight, so `1991-10-20` in
 * `America/Sao_Paulo` ends at `1991-10-21T01:59:59.999Z`. A date or zone that
 * is not usable gives `undefined`. The input is not mutated, and the result
 * is a new `Date`.
 *
 * @example
 * endOfUnit({ date: "2026-11-26T15:45:00Z", unit: "day", timeZone: "UTC" })?.toISOString() // "2026-11-26T23:59:59.999Z"
 * endOfUnit({ date: "2026-11-26T15:45:00Z", unit: "year", timeZone: "UTC" })?.toISOString() // "2026-12-31T23:59:59.999Z"
 * @see {@link startOfUnit} Returns the first millisecond of the same unit.
 * @see {@link differenceInCalendarUnit} Counts boundaries between two instants.
 * @see {@link roundToUnit} Rounds a date to a unit increment.
 * @see {@link bucketDatesByUnit} Groups dates into consecutive buckets of a unit.
 */
export function endOfUnit(
    endOfUnitArguments: EndOfUnitArgumentsType,
): Date | undefined {
    const { date, unit, timeZone, weekStartsOn = 1 } = endOfUnitArguments;
    const zone = resolveTimeZone({ timeZone });
    if (zone === undefined) return undefined;

    const resolved = readDateInput({
        value: date,
        timeZone: zone,
    });
    if (resolved === undefined) return undefined;

    return dateFromInstant(
        endOfInstant({
            epochMilliseconds: resolved.getTime(),
            unit,
            timeZone: zone,
            weekStartsOn,
        }),
    );
}
