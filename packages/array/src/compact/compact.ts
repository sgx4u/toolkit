import type { FalsyType } from "./compact.type.js";

/**
 * Returns a new array without the falsy items.
 *
 * `false`, `0`, `-0`, `0n`, `""`, `null`, `undefined` and `NaN` are removed.
 * Every other value is kept in its original order. An empty array gives `[]`.
 * The result is always a new array and the input is not mutated.
 *
 * @example
 * compact([0, 1, false, "a", null]) // [1, "a"]
 * @see {@link compactNullish} Removes only `null` and `undefined`, and keeps `0`, `false` and `""`.
 */
export function compact<Item>(
    array: readonly Item[],
): Exclude<Item, FalsyType>[] {
    return array.filter(Boolean) as Exclude<Item, FalsyType>[];
}
