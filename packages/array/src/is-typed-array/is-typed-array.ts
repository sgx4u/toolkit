import type { TypedArrayType } from "./is-typed-array.type.js";

/**
 * Reports whether `value` is a typed array.
 *
 * Every typed array class matches, empty or not. A `DataView` is a view on a
 * buffer, not a typed array, and neither is an `ArrayBuffer`, an ordinary
 * array, an array-like object, an iterable, `null` or `undefined`. A `true`
 * result narrows the value to the union of the ES2024 typed array classes.
 *
 * @example
 * isTypedArray(new Uint8Array([1])) // true
 * isTypedArray(new DataView(new ArrayBuffer(8))) // false
 * isTypedArray([1]) // false
 * @see {@link isArrayLike} Also accepts strings and plain objects with a `length`.
 */
export function isTypedArray(value: unknown): value is TypedArrayType {
    return ArrayBuffer.isView(value) && !(value instanceof DataView);
}
