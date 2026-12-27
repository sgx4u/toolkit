import { calendarBoundariesBetween } from "../utils/arithmetic.util.js";
import { readDateInput } from "../utils/date-input.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { DifferenceInCalendarUnitArgumentsType } from "./difference-in-calendar-unit.type.js";

/**
 * Counts calendar boundaries crossed between two dates.
 *
 * December 31 to January 1 is one year even though one calendar day passed. A
 * week uses `weekStartsOn`. The result is negative when `later` is before
 * `earlier`. An unusable zone or a date that is not usable gives `undefined`.
 * The inputs are not mutated.
 *
 * @returns The signed number of boundaries, or `undefined` when either date or an option cannot be used.
 * @example
 * differenceInCalendarUnit({ later: "2027-01-01T00:00:00Z", earlier: "2026-12-31T00:00:00Z", unit: "year", timeZone: "UTC" }) // 1
 * differenceInCalendarUnit({ later: "2026-02-01T00:00:00Z", earlier: "2026-01-31T00:00:00Z", unit: "month", timeZone: "UTC" }) // 1
 * differenceInCalendarUnit({ later: "2024-03-01T00:00:00Z", earlier: "2024-02-28T00:00:00Z", unit: "day", timeZone: "UTC" }) // 2
 * @see {@link differenceInUnit} Counts whole units that fit between the instants.
 * @see {@link endOfUnit} Returns the last millisecond of a unit.
 * @see {@link startOfUnit} Returns the first millisecond of a unit.
 * @see {@link getProrationFactor} Uses this day count for a `"day"` proration.
 * @see {@link getRelativeDateGroup} Groups a date by this day count from now.
 * @see {@link getDateStreak} Counts consecutive active calendar days.
 */
export function differenceInCalendarUnit(
    differenceInCalendarUnitArguments: DifferenceInCalendarUnitArgumentsType,
): number | undefined {
    const {
        later,
        earlier,
        unit,
        timeZone,
        weekStartsOn = 1,
    } = differenceInCalendarUnitArguments;
    const zone = resolveTimeZone({ timeZone });
    if (zone === undefined) return undefined;

    const laterInstant = readDateInput({
        value: later,
        timeZone: zone,
    });
    const earlierInstant = readDateInput({
        value: earlier,
        timeZone: zone,
    });
    if (laterInstant === undefined || earlierInstant === undefined) {
        return undefined;
    }

    return calendarBoundariesBetween({
        laterEpoch: laterInstant.getTime(),
        earlierEpoch: earlierInstant.getTime(),
        unit,
        timeZone: zone,
        weekStartsOn,
    });
}
