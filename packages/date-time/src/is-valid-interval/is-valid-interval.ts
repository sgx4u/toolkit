import type { IntervalType } from "../types/interval.type.js";
import type { TimeZoneOptionsType } from "../types/options.type.js";
import { assertOptionalTimeZone } from "../utils/time-zone.util.js";
import { isIntervalValue } from "../utils/interval.util.js";

/**
 * Reports whether a value is a half-open interval.
 *
 * Both sides must be real dates and `end` must not be before `start`.
 * A date-only string is midnight in `timeZone`. A value that is not an
 * interval does not throw, but an unusable `timeZone` does.
 *
 * @param value - Any value.
 * @throws {@link RangeError} When `timeZone` is not usable.
 *
 * @example
 * isValidInterval({ start: new Date(0), end: new Date(1) }); // true
 */
export function isValidInterval(
    value: unknown,
    { timeZone }: TimeZoneOptionsType = {},
): value is IntervalType {
    return isIntervalValue(
        value,
        assertOptionalTimeZone({ functionName: "isValidInterval", timeZone }),
    );
}
