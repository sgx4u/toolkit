import type { DurationType } from "../types/duration.type.js";
import { durationBetweenInstants } from "../utils/arithmetic.util.js";
import { readDateInput } from "../utils/date-input.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { DifferenceAsDurationArgumentsType } from "./difference-as-duration.type.js";

/**
 * Breaks the distance from `earlier` to `later` into a duration.
 *
 * Adding the result to `earlier` with `addDuration` in the same zone returns
 * `later` when `smallestUnit` is `"millisecond"`. A smaller clock unit may be
 * fractional so the elapsed time still matches. Weeks appear only when
 * `largestUnit` or `smallestUnit` is `"week"`. A quarter is three months in
 * `months`, and a `smallestUnit` of `"quarter"` keeps whole quarters only.
 * Zero fields are omitted. `smallestUnit` larger than `largestUnit`, an
 * unusable zone, or a date that is not usable gives `undefined`. The New York
 * spring-forward morning from 01:00 to 03:00 wall time is still two elapsed
 * hours. The inputs are not mutated.
 *
 * @returns The broken-down duration, or `undefined` when either date or an option cannot be used.
 * @example
 * differenceAsDuration({ later: "2026-01-01T01:00:00Z", earlier: "2026-01-01T00:00:00Z", timeZone: "UTC" }) // { hours: 1 }
 * differenceAsDuration({ later: "2025-03-01T00:00:00Z", earlier: "2024-02-29T00:00:00Z", timeZone: "UTC" }) // { years: 1, days: 1 }
 * differenceAsDuration({ later: "2025-01-01T12:00:00Z", earlier: "2024-12-31T00:00:00Z", timeZone: "UTC", largestUnit: "day" }) // { days: 1, hours: 12 }
 * differenceAsDuration({ later: "2024-03-10T08:00:00Z", earlier: "2024-03-10T06:00:00Z", timeZone: "America/New_York", largestUnit: "hour" }) // { hours: 2 }
 * @see {@link addDuration} Adds this duration back onto a date.
 * @see {@link differenceInUnit} Counts whole units between two instants.
 * @see {@link formatDuration} Writes the duration as text.
 */
export function differenceAsDuration(
    differenceAsDurationArguments: DifferenceAsDurationArgumentsType,
): DurationType | undefined {
    const {
        later,
        earlier,
        timeZone,
        largestUnit = "year",
        smallestUnit = "millisecond",
    } = differenceAsDurationArguments;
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

    return durationBetweenInstants({
        laterEpoch: laterInstant.getTime(),
        earlierEpoch: earlierInstant.getTime(),
        timeZone: zone,
        largestUnit,
        smallestUnit,
    });
}
