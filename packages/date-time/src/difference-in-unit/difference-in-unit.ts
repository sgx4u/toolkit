import { differenceInInstantUnit } from "../utils/arithmetic.util.js";
import { readDateInput } from "../utils/date-input.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { DifferenceInUnitArgumentsType } from "./difference-in-unit.type.js";

/**
 * Counts whole units from `earlier` to `later`.
 *
 * Calendar units are counted on the wall clock: the largest count that, added
 * to `earlier`, does not pass `later`. Clock units divide the elapsed
 * milliseconds. The result is negative when `later` is earlier. 28 February
 * 2024 to 1 March 2024 is two calendar days because 2024 is a leap year. A
 * date or `timeZone` that is not usable gives `undefined`. The inputs are not
 * mutated.
 *
 * @returns The signed unit count, or `undefined` when either date or an option cannot be used.
 * @example
 * differenceInUnit({ later: "2026-03-01T00:00:00Z", earlier: "2026-01-31T00:00:00Z", unit: "month", timeZone: "UTC" }) // 1
 * differenceInUnit({ later: "2026-01-01T01:30:00Z", earlier: "2026-01-01T00:00:00Z", unit: "hour", timeZone: "UTC", rounding: "round" }) // 2
 * differenceInUnit({ later: "2024-03-01T00:00:00Z", earlier: "2024-02-28T00:00:00Z", unit: "day", timeZone: "UTC" }) // 2
 * differenceInUnit({ later: "2025-02-28T00:00:00Z", earlier: "2024-02-29T00:00:00Z", unit: "year", timeZone: "UTC" }) // 1
 * @see {@link differenceInCalendarUnit} Counts boundaries crossed, not whole units that fit.
 * @see {@link differenceAsDuration} Returns the distance as a duration.
 */
export function differenceInUnit(
    differenceInUnitArguments: DifferenceInUnitArgumentsType,
): number | undefined {
    const {
        later,
        earlier,
        unit,
        timeZone,
        rounding = "truncate",
    } = differenceInUnitArguments;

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

    return differenceInInstantUnit({
        laterEpoch: laterInstant.getTime(),
        earlierEpoch: earlierInstant.getTime(),
        unit,
        timeZone: zone,
        rounding,
    });
}
