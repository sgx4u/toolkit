import { endOfInstant } from "../utils/arithmetic.util.js";
import { readDateInput, dateFromInstant } from "../utils/date-input.util.js";
import {
    resolveTimeZone,
    resolveWeekStartsOn,
} from "../utils/time-zone.util.js";
import { assertBoundaryUnit } from "../utils/unit.util.js";
import type { EndOfUnitArgumentsType } from "./end-of-unit.type.js";

/**
 * Returns the last millisecond of the unit that contains a date.
 *
 * The result is one millisecond before the next unit starts.
 *
 * @returns A new `Date`, or `undefined` when `date` is not usable.
 * @throws {@link TypeError} When `unit` is not a string.
 * @throws {@link RangeError} When `unit`, `weekStartsOn`, or `timeZone` is invalid.
 * @example
 * endOfUnit({
 *   date: "2026-11-26T15:45:00Z",
 *   unit: "day",
 *   timeZone: "UTC",
 * })?.toISOString(); // "2026-11-26T23:59:59.999Z"
 */
export function endOfUnit({
    date,
    unit,
    timeZone,
    weekStartsOn,
}: EndOfUnitArgumentsType): Date | undefined {
    const zone = resolveTimeZone({ functionName: "endOfUnit", timeZone });
    const boundaryUnit = assertBoundaryUnit({
        functionName: "endOfUnit",
        value: unit,
    });
    const weekStart = resolveWeekStartsOn({
        weekStartsOn: weekStartsOn,
        functionName: "endOfUnit",
    });
    const resolved = readDateInput({
        functionName: "endOfUnit",
        value: date,
        timeZone: zone,
    });
    if (resolved === undefined) return undefined;

    return dateFromInstant(
        endOfInstant({
            functionName: "endOfUnit",
            epochMilliseconds: resolved.getTime(),
            unit: boundaryUnit,
            timeZone: zone,
            weekStartsOn: weekStart,
        }),
    );
}
