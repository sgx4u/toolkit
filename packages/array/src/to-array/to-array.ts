import {
    copyArray,
    isArrayLikeValue,
    isIterableValue,
    isTypedArrayValue,
} from "../utils/array.util.js";

/** The longest array the language allows, `2^32 - 1`. */
const maximumArrayLength = 4_294_967_295;

/**
 * Copies an array-like or iterable value into a new dense array.
 *
 * A real array, a typed array, a string, another iterable, or an
 * array-like object is copied. Strings become characters. Generators and
 * `Set` values are iterables and are copied. Holes in an array or an
 * array-like object become `undefined`. `null`, `undefined`, functions,
 * and plain objects that are not array-like return `undefined`. An
 * array-like object whose `length` is above `2^32 - 1`, the longest
 * array allowed, returns `undefined` instead of a native error. The input
 * is not mutated, and a copied array is a new array.
 *
 * @returns A new dense array, or `undefined` when `value` cannot be copied.
 * @example
 * toArray("text");
 */
export function toArray(value: unknown): unknown[] | undefined {
    if (value === null || value === undefined || typeof value === "function") {
        return undefined;
    }

    if (Array.isArray(value)) return copyArray(value);
    if (typeof value === "string") return Array.from(value);
    if (isTypedArrayValue(value) || isIterableValue(value)) {
        return Array.from(value as Iterable<unknown>);
    }

    if (isArrayLikeValue(value) && value.length <= maximumArrayLength) {
        return Array.from(value);
    }

    return undefined;
}
