import { dateFromInstant } from "../utils/date-input.util.js";

/**
 * Returns a date from whole or fractional Unix seconds.
 *
 * The result is rounded to the nearest millisecond, which is the precision
 * `Date` can store.
 *
 * @returns A new `Date`, or `undefined` when the value is not usable.
 * @example
 * fromUnixSeconds(0)?.toISOString(); // "1970-01-01T00:00:00.000Z"
 */
export function fromUnixSeconds(seconds: number): Date | undefined {
    if (typeof seconds !== "number") return undefined;

    return dateFromInstant(Math.round(seconds * 1_000));
}
