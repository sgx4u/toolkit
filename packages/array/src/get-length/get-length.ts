import { isArrayLikeValue } from "../utils/array.util.js";

/**
 * Returns the length of an array, a typed array, or an array-like value.
 *
 * Strings are array-like, so their length counts UTF-16 code units, as
 * `String#length` does: `"😀"` has length `2`.
 * Functions are excluded even when they have a `length`. Plain objects
 * without a valid length, `null`, and `undefined` return `undefined`. A
 * valid length is an integer from `0` through `2^53 - 1`. The value is
 * not mutated. Bad input does not throw;
 * an error from a getter or proxy on the value propagates.
 *
 * @example
 * getLength("text");
 */
export function getLength(value: unknown): number | undefined {
    if (!isArrayLikeValue(value)) return undefined;

    // `+ 0` turns a length of `-0` into `0`.
    return value.length + 0;
}
