import type { NonEmptyArrayType } from "./is-non-empty-array.type.js";

/**
 * Reports whether `value` is an array with at least one item.
 *
 * A `true` result narrows the value to a non-empty tuple of its own item type:
 * a readonly array narrows to a readonly tuple, and an `unknown` value to
 * `[unknown, ...unknown[]]`. Only a real array matches, whatever its items are,
 * so `[undefined]` is non-empty. An empty array, `null`, `undefined`, a string,
 * a typed array, a `Set` and an array-like object give `false`.
 *
 * @example
 * isNonEmptyArray([1]) // true
 * isNonEmptyArray([]) // false
 * @see {@link isArrayLike} Also accepts strings, typed arrays and objects with a `length`.
 */
export function isNonEmptyArray<Item>(
    value: Item[] | null | undefined,
): value is NonEmptyArrayType<Item>;
export function isNonEmptyArray<Item>(
    value: readonly Item[] | null | undefined,
): value is readonly [Item, ...Item[]];
export function isNonEmptyArray(
    value: unknown,
): value is NonEmptyArrayType<unknown>;
export function isNonEmptyArray(value: unknown): boolean {
    return Array.isArray(value) && value.length > 0;
}
