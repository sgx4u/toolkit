import type { IntervalType } from "../types/interval.type.js";
import { readIntervalOrUndefined } from "../utils/interval.util.js";
import { assertOptionalTimeZone } from "../utils/time-zone.util.js";
import type { CreateIntervalArgumentsType } from "./create-interval.type.js";

/**
 * Builds a half-open interval.
 *
 * `start` equal to `end` is empty and valid.
 *
 * A date-only string is midnight in `timeZone`.
 *
 * @returns A new interval, or `undefined` when either side is not a real date or `end` is before `start`. The inputs are not mutated.
 * @throws {@link RangeError} When `timeZone` is not usable.
 * @example
 * createInterval({
 *   start: "2026-01-01T00:00:00Z",
 *   end: "2026-01-02T00:00:00Z",
 * })?.start.toISOString(); // "2026-01-01T00:00:00.000Z"
 */
export function createInterval({
    start,
    end,
    timeZone,
}: CreateIntervalArgumentsType): IntervalType | undefined {
    return readIntervalOrUndefined({
        functionName: "createInterval",
        value: { start, end },
        timeZone: assertOptionalTimeZone({
            functionName: "createInterval",
            timeZone,
        }),
    });
}
