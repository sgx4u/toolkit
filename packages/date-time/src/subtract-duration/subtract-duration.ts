import { shiftDate } from "../utils/shift-date.util.js";
import type { SubtractDurationArgumentsType } from "./subtract-duration.type.js";

/**
 * Subtracts a duration from a date.
 *
 * This is `addDuration` with every field negated. The same overflow and
 * daylight-saving rules apply.
 *
 * @returns A new `Date`, or `undefined` when `date` or `duration` is not usable.
 * @throws {@link RangeError} When `timeZone` is not a usable zone, `disambiguation` or `overflow` is not a known mode, the day does not exist and `overflow` is `"reject"`, or `"reject"` hits a gap or overlap.
 * @example
 * subtractDuration({ date: "2026-03-31T00:00:00Z", duration: { months: 1 }, timeZone: "UTC" })?.toISOString(); // "2026-02-28T00:00:00.000Z"
 */
export function subtractDuration(
    subtractDurationArguments: SubtractDurationArgumentsType,
): Date | undefined {
    return shiftDate({
        ...subtractDurationArguments,
        direction: -1,
        functionName: "subtractDuration",
    });
}
