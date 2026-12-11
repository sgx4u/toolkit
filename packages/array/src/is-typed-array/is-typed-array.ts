import { isTypedArrayValue } from "../utils/array.util.js";

/**
 * Reports whether `value` is a typed array.
 *
 * `DataView` is an `ArrayBuffer` view and is not a typed array. Ordinary
 * arrays, array-like objects, and iterables are not typed arrays. The
 * value is not mutated. Bad input does not throw;
 * an error from a getter or proxy on the value propagates.
 *
 * @example
 * isTypedArray(new Uint8Array([1]));
 */
export function isTypedArray(value: unknown): boolean {
    return isTypedArrayValue(value);
}
