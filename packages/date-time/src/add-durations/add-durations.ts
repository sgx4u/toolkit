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
 * The result must share one sign, so a sum that mixes signs has no
 * duration. When a fraction would sit on a field that is not the smallest,
 * such as 1.5 hours plus 30 minutes, the clock fields are written again in
 * hours, minutes, seconds, and milliseconds: `{ hours: 2 }`.
 *
 * @returns A new duration with zero fields omitted, or `undefined` when either duration is not usable or the sum has no duration.
 * @example
 * addDurations({ first: { hours: 1 }, second: { minutes: 30 } }); // { hours: 1, minutes: 30 }
 */
export function addDurations({
    first,
    second,
}: AddDurationsArgumentsType): DurationType | undefined {
    const left = readDuration(first);
    const right = readDuration(second);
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
