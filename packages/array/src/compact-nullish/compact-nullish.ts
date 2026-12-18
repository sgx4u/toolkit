/**
 * Returns a new array without `null` and `undefined`.
 *
 * Only `null` and `undefined` are removed. `0`, `false`, `""` and `NaN` are
 * kept, and the order is unchanged. An empty array gives `[]`. The result is
 * always a new array and the input is not mutated.
 *
 * @example
 * compactNullish([0, null, "", undefined, 1]) // [0, "", 1]
 * @see {@link compact} Removes every falsy item, not only `null` and `undefined`.
 */
export function compactNullish<Item>(
    array: readonly Item[],
): NonNullable<Item>[] {
    return array.filter((item) => item != null) as NonNullable<Item>[];
}
