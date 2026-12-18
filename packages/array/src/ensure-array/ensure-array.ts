/**
 * Returns `value` as a new array.
 *
 * An array is copied shallowly into a new array, and an empty array gives a new
 * `[]`. `null` and `undefined` become `[]`. Any other value, including `0`,
 * `false`, `""` or an object, becomes a one-item array. The input is never
 * mutated or returned as is.
 *
 * @decision A string or a typed array becomes a one-item array, not one item per character or element.
 * @example
 * ensureArray(null) // []
 * ensureArray([1, 2]) // [1, 2], a new array
 * ensureArray("text") // ["text"]
 */
export function ensureArray<Item>(
    value: Item | readonly Item[] | null | undefined,
): Item[] {
    if (value === null || value === undefined) return [];
    if (Array.isArray(value)) return [...(value as readonly Item[])];

    return [value as Item];
}
