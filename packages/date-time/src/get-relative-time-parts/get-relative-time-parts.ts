import type { RelativeTimePartsType } from "../types/relative-time.type.js";
import { readDateInput, readNowInput } from "../utils/date-input.util.js";
import { rangeError } from "../utils/error.util.js";
import { chooseRelativeTime } from "../utils/relative-time.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import { isTimeUnit } from "../utils/unit.util.js";
import type { GetRelativeTimePartsArgumentsType } from "./get-relative-time-parts.type.js";

/**
 * Returns the signed relative-time value and the unit that was chosen.
 *
 * Negative means the past. `"auto"` never chooses weeks.
 *
 * @returns The value and the unit, or `undefined` when `date` or `now` is not usable.
 * @throws {@link RangeError} When `unit` is invalid.
 * @example
 * getRelativeTimeParts({
 *   date: "2026-01-01T03:00:00Z",
 *   now: "2026-01-01T00:00:00Z",
 * }); // { value: 3, unit: "hour" }
 */
export function getRelativeTimeParts({
    date,
    unit = "auto",
    now,
}: GetRelativeTimePartsArgumentsType): RelativeTimePartsType | undefined {
    if (unit !== "auto" && !isTimeUnit(unit)) {
        throw rangeError({
            functionName: "getRelativeTimeParts",
            argumentName: "unit",
            requirement: 'a time unit or "auto"',
            value: unit,
        });
    }

    const timeZone = resolveTimeZone({
        functionName: "getRelativeTimeParts",
        timeZone: undefined,
    });
    const instant = readDateInput({
        functionName: "getRelativeTimeParts",
        value: date,
    });
    if (instant === undefined) return undefined;

    const reference = readNowInput({
        functionName: "getRelativeTimeParts",
        now,
        timeZone,
    });
    if (reference === undefined) return undefined;

    return chooseRelativeTime({
        functionName: "getRelativeTimeParts",
        laterEpoch: instant.getTime(),
        earlierEpoch: reference.getTime(),
        timeZone,
        unit,
    });
}
