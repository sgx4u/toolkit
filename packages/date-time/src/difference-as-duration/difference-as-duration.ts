import type { DurationType } from "../types/duration.type.js";
import { durationBetweenInstants } from "../utils/arithmetic.util.js";
import { readDateInput } from "../utils/date-input.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import { assertTimeUnit } from "../utils/unit.util.js";
import type { DifferenceAsDurationArgumentsType } from "./difference-as-duration.type.js";

/**
 * Breaks the distance from `earlier` to `later` into a duration.
 *
 * Adding the result to `earlier` with `addDuration` in the same zone
 * returns `later` when `smallestUnit` is `"millisecond"`. A smaller clock
 * unit may be fractional so the elapsed time still matches. Weeks appear
 * only when `largestUnit` or `smallestUnit` is `"week"`.
 *
 * @returns The broken-down duration. Zero fields are omitted, or `undefined` when either date is not usable.
 * @throws {@link TypeError} When a unit is not a string.
 * @throws {@link RangeError} When a unit is unknown, or `smallestUnit` is larger than `largestUnit`.
 * @example
 * differenceAsDuration({
 *   later: "2026-01-01T01:00:00Z",
 *   earlier: "2026-01-01T00:00:00Z",
 *   timeZone: "UTC",
 * }); // { hours: 1 }
 */
export function differenceAsDuration({
    later,
    earlier,
    timeZone,
    largestUnit = "year",
    smallestUnit = "millisecond",
}: DifferenceAsDurationArgumentsType): DurationType | undefined {
    const zone = resolveTimeZone({
        functionName: "differenceAsDuration",
        timeZone,
    });
    const largest = assertTimeUnit({
        functionName: "differenceAsDuration",
        value: largestUnit,
        argumentName: "largestUnit",
    });
    const smallest = assertTimeUnit({
        functionName: "differenceAsDuration",
        value: smallestUnit,
        argumentName: "smallestUnit",
    });
    const laterInstant = readDateInput({
        functionName: "differenceAsDuration",
        value: later,
        timeZone: zone,
    });
    const earlierInstant = readDateInput({
        functionName: "differenceAsDuration",
        value: earlier,
        timeZone: zone,
    });

    if (laterInstant === undefined || earlierInstant === undefined) {
        return undefined;
    }

    return durationBetweenInstants({
        functionName: "differenceAsDuration",
        laterEpoch: laterInstant.getTime(),
        earlierEpoch: earlierInstant.getTime(),
        timeZone: zone,
        largestUnit: largest,
        smallestUnit: smallest,
    });
}
