import { readIncrement, roundInstant } from "../utils/arithmetic.util.js";
import { dateFromInstant, readDateInput } from "../utils/date-input.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { RoundToUnitArgumentsType } from "./round-to-unit.type.js";

/**
 * Rounds a date to a unit increment.
 *
 * An increment must divide the next larger unit: `1000` for milliseconds,
 * `60` for seconds and minutes, `24` for hours, `12` for months, and `4` for
 * quarters. Years and decades take any increment and count from year 0, so
 * `5` years rounds to 2025 or 2030. Weeks and days take only `1`. Any other
 * increment, such as `7` minutes, gives `undefined`. `"nearest"` at the exact
 * halfway point moves to the later boundary. Units are measured on the wall
 * clock in `timeZone`. A daylight-saving gap that removes the rounded
 * boundary moves forward to the first instant that exists.
 * `2024-03-10T06:40:00Z` is 1:40 in `America/New_York`; rounding that instant
 * to the hour returns `2024-03-10T07:00:00.000Z`, because 2:00 does not
 * exist. An instant in a repeated hour keeps its own occurrence, and 1:59:40
 * in the first pass rounds to the minute as 1:00 in the second. When the
 * clock falls back over midnight, rounding up goes to the midnight that ends
 * the day for good, so the result is never before the date. A date that is
 * not a real date, or an unusable zone, gives `undefined`. The input is not
 * mutated, and the result is a new `Date`.
 *
 * @example
 * roundToUnit({ date: "2024-06-15T10:07:30Z", unit: "minute", timeZone: "UTC", increment: 15 })?.toISOString() // "2024-06-15T10:15:00.000Z"
 * roundToUnit({ date: "2024-06-15T10:07:00Z", unit: "minute", timeZone: "UTC", increment: 15, mode: "down" })?.toISOString() // "2024-06-15T10:00:00.000Z"
 * roundToUnit({ date: "2024-06-15T10:07:00Z", unit: "minute", timeZone: "UTC", increment: 15, mode: "up" })?.toISOString() // "2024-06-15T10:15:00.000Z"
 * @see {@link startOfUnit} Returns the first millisecond of a unit.
 * @see {@link roundDuration} Rounds a duration to a unit.
 * @see {@link endOfUnit} Returns the last millisecond of a unit.
 */
export function roundToUnit(
    roundToUnitArguments: RoundToUnitArgumentsType,
): Date | undefined {
    const {
        date,
        unit,
        timeZone,
        weekStartsOn = 1,
        increment = 1,
        mode = "nearest",
    } = roundToUnitArguments;

    const zone = resolveTimeZone({ timeZone });
    if (zone === undefined) return undefined;

    const checkedIncrement = readIncrement({
        increment,
        unit,
    });
    if (checkedIncrement === undefined) return undefined;

    const resolved = readDateInput({
        value: date,
        timeZone: zone,
    });
    if (resolved === undefined) return undefined;

    return dateFromInstant(
        roundInstant({
            epochMilliseconds: resolved.getTime(),
            unit,
            timeZone: zone,
            weekStartsOn,
            increment: checkedIncrement,
            mode,
        }),
    );
}
