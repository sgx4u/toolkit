import type { DurationType } from "../types/duration.type.js";
import { millisecondsToDuration } from "../milliseconds-to-duration/milliseconds-to-duration.js";
import {
    clockMilliseconds,
    durationFieldNames,
    isDurationValue,
    readDuration,
} from "../utils/duration.util.js";
import type { AddDurationsArgumentsType } from "./add-durations.type.js";

/**
 * Adds two durations field by field.
 *
 * The result must share one sign, so a sum that mixes signs has no duration
 * and is `undefined`. When a fraction would sit on a field that is not the
 * smallest, such as 1.5 hours plus 30 minutes, the clock fields are written
 * again in hours, minutes, seconds, and milliseconds: `{ hours: 2 }`. Months
 * are not carried into years: 11 months plus 1 month is 12 months. Zero
 * fields are omitted. A duration that is not usable, or a sum too large for
 * a number, is `undefined`. The inputs are not changed.
 *
 * @returns A new duration, or `undefined` when either duration is not usable or the sum has no duration.
 * @example
 * addDurations({ first: { hours: 1 }, second: { minutes: 30 } }) // { hours: 1, minutes: 30 }
 * addDurations({ first: { months: 11 }, second: { months: 1 } }) // { months: 12 }
 * addDurations({ first: { hours: 1.5 }, second: { minutes: 30 } }) // { hours: 2 }
 * addDurations({ first: { hours: 1 }, second: { days: -1 } }) // undefined
 * @see {@link addDuration} Applies a duration to a date.
 * @see {@link negateDuration} Flips the sign of every field.
 * @see {@link compareDurations} Compares two durations by their length.
 * @see {@link normalizeDuration} Balances a duration so smaller units do not overflow.
 */
export function addDurations(
    addDurationsArguments: AddDurationsArgumentsType,
): DurationType | undefined {
    const left = readDuration(addDurationsArguments.first);
    const right = readDuration(addDurationsArguments.second);
    if (left === undefined || right === undefined) return undefined;

    const sum: DurationType = {};
    for (const fieldName of durationFieldNames) {
        const total = (left[fieldName] ?? 0) + (right[fieldName] ?? 0);
        if (total !== 0) {
            sum[fieldName] = total;
        }
    }

    if (isDurationValue(sum)) return sum;

    const signs = durationFieldNames.map((fieldName) =>
        Math.sign(sum[fieldName] ?? 0),
    );
    if (signs.includes(1) && signs.includes(-1)) return undefined;

    const calendar: DurationType = {};
    for (const fieldName of ["years", "months", "weeks", "days"] as const) {
        if (sum[fieldName] !== undefined) calendar[fieldName] = sum[fieldName];
    }

    const clock = millisecondsToDuration({
        milliseconds: clockMilliseconds(sum),
        largestUnit: "hour",
    });
    if (clock === undefined) return undefined;

    const combined = { ...calendar, ...clock };

    return isDurationValue(combined) ? combined : undefined;
}
