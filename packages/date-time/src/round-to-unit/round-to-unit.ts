import { assertIncrement, roundInstant } from "../utils/arithmetic.util.js";
import { readDateInput, dateFromInstant } from "../utils/date-input.util.js";
import { rangeError } from "../utils/error.util.js";
import {
    resolveTimeZone,
    resolveWeekStartsOn,
} from "../utils/time-zone.util.js";
import { assertBoundaryUnit } from "../utils/unit.util.js";
import type { RoundToUnitArgumentsType } from "./round-to-unit.type.js";

/**
 * Rounds a date to a unit increment.
 *
 * An increment must divide the next larger unit: 60 for minutes and
 * seconds, 24 for hours, 12 for months, and 4 for quarters. Years and
 * decades take any increment, counted from year 0. Weeks and days take only
 * 1. `"nearest"` at the exact halfway point moves away from the
 * earlier boundary.
 *
 * @returns A new `Date`, or `undefined` when `date` is not a real date.
 * @throws {@link RangeError} When `increment` does not divide the next larger unit, `unit` is unknown, `mode` is unknown, or `weekStartsOn` or `timeZone` is invalid.
 * @example
 * roundToUnit({ date: "2024-06-15T10:07:30Z", unit: "minute", timeZone: "UTC", increment: 15 })?.toISOString(); // "2024-06-15T10:15:00.000Z"
 */
export function roundToUnit({
    date,
    unit,
    timeZone,
    weekStartsOn,
    increment = 1,
    mode = "nearest",
}: RoundToUnitArgumentsType): Date | undefined {
    if (mode !== "nearest" && mode !== "down" && mode !== "up") {
        throw rangeError({
            functionName: "roundToUnit",
            argumentName: "mode",
            requirement: `"nearest", "down", or "up"`,
            value: mode,
        });
    }

    const zone = resolveTimeZone({ functionName: "roundToUnit", timeZone });
    const boundaryUnit = assertBoundaryUnit({
        functionName: "roundToUnit",
        value: unit,
    });
    const weekStart = resolveWeekStartsOn({
        functionName: "roundToUnit",
        weekStartsOn,
    });
    assertIncrement({
        functionName: "roundToUnit",
        increment,
        unit: boundaryUnit,
    });
    const resolved = readDateInput({
        functionName: "roundToUnit",
        value: date,
        timeZone: zone,
    });
    if (resolved === undefined) return undefined;

    return dateFromInstant(
        roundInstant({
            functionName: "roundToUnit",
            epochMilliseconds: resolved.getTime(),
            unit: boundaryUnit,
            timeZone: zone,
            weekStartsOn: weekStart,
            increment,
            mode,
        }),
    );
}
