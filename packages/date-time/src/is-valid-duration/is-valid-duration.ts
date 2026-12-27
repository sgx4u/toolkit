import type { DurationType } from "../types/duration.type.js";
import { isDurationValue } from "../utils/duration.util.js";

/**
 * Reports whether a value is a duration.
 *
 * Known fields must be finite numbers and share one sign. The empty object
 * is a zero duration. Only a plain object is a duration, so a `Date`, a
 * `Map`, and an instance of a class are not. A fraction is allowed only on
 * the smallest non-zero clock field. A value that is not a duration is
 * `false`.
 *
 * @throws An error that a getter on the caller's own object throws.
 * @example
 * isValidDuration({ hours: 1, minutes: 30 }) // true
 * isValidDuration({}) // true
 * isValidDuration({ hours: 1, minutes: -30 }) // false
 * isValidDuration({ days: 1.5 }) // false
 * @see {@link negateDuration} Flips the sign of every field.
 * @see {@link millisecondsToDuration} Splits a millisecond length into fields.
 * @see {@link getIntervalDuration} Measures an interval as a duration.
 */
export function isValidDuration(value: unknown): value is DurationType {
    return isDurationValue(value);
}
