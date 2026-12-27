/**
 * Reports whether `value` is a string or an object with a safe non-negative
 * integer `length`.
 *
 * Arrays, typed arrays, strings and objects whose `length` is an integer from
 * `0` through `2^53 - 1` are array-like. A negative, fractional, `NaN`,
 * non-number or larger `length` is not. Functions are not array-like, even
 * though they have a `length`. `null`, `undefined`, numbers and objects without
 * a `length` give `false`. A `true` result narrows the value to
 * `ArrayLike<unknown>`.
 *
 * @example
 * isArrayLike({ length: 2 }) // true
 * isArrayLike("text") // true
 * isArrayLike(() => undefined) // false
 * @see {@link isTypedArray} Accepts only typed arrays.
 * @see {@link isNonEmptyArray} Accepts only real arrays with at least one item.
 */
export function isArrayLike(value: unknown): value is ArrayLike<unknown> {
    if (typeof value === "string") return true;
    if (typeof value !== "object" || value === null) return false;

    const { length } = value as { length?: unknown };

    return (
        typeof length === "number" &&
        Number.isSafeInteger(length) &&
        length >= 0
    );
}
