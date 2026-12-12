import { differenceInInstantUnit } from "../utils/arithmetic.util.js";
import { readDateInput } from "../utils/date-input.util.js";
import { rangeError } from "../utils/error.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import { assertTimeUnit } from "../utils/unit.util.js";
import type { DifferenceInUnitArgumentsType } from "./difference-in-unit.type.js";

/**
 * Counts whole units from `earlier` to `later`.
 *
 * Calendar units are counted on the wall clock: the largest count that,
 * added to `earlier`, does not pass `later`. Clock units divide the
 * elapsed milliseconds. The result is negative when `later` is earlier.
 *
 * @returns The signed unit count, or `undefined` when either date is not usable.
 * @throws {@link TypeError} When `unit` is not a string.
 * @throws {@link RangeError} When `unit`, `rounding`, or `timeZone` is invalid.
 * @example
 * differenceInUnit({
 *   later: "2026-03-01T00:00:00Z",
 *   earlier: "2026-01-31T00:00:00Z",
 *   unit: "month",
 *   timeZone: "UTC",
 * }); // 1
 */
export function differenceInUnit({
    later,
    earlier,
    unit,
    timeZone,
    rounding = "truncate",
}: DifferenceInUnitArgumentsType): number | undefined {
    if (
        rounding !== "truncate" &&
        rounding !== "floor" &&
        rounding !== "ceil" &&
        rounding !== "round"
    ) {
        throw rangeError({
            functionName: "differenceInUnit",
            argumentName: "rounding",
            requirement: `"truncate", "floor", "ceil", or "round"`,
            value: rounding,
        });
    }

    const zone = resolveTimeZone({
        functionName: "differenceInUnit",
        timeZone,
    });
    const checkedUnit = assertTimeUnit({
        functionName: "differenceInUnit",
        value: unit,
    });
    const laterInstant = readDateInput({
        functionName: "differenceInUnit",
        value: later,
        timeZone: zone,
    });
    const earlierInstant = readDateInput({
        functionName: "differenceInUnit",
        value: earlier,
        timeZone: zone,
    });
    if (laterInstant === undefined || earlierInstant === undefined) {
        return undefined;
    }

    return differenceInInstantUnit({
        functionName: "differenceInUnit",
        laterEpoch: laterInstant.getTime(),
        earlierEpoch: earlierInstant.getTime(),
        unit: checkedUnit,
        timeZone: zone,
        rounding,
    });
}
