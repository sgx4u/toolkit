import type { IterateeType } from "../types/iteratee.type.js";

/**
 * Reads the key of the item at `index` of `list`: a property of it, the
 * result of a function, or the item itself without `by`. A `null` or
 * `undefined` item has no properties, so its key is `undefined`.
 *
 * @example
 * readKey([{ id: 7 }], 0, "id") // 7
 */
export function readKey<Item>(
    list: readonly Item[],
    index: number,
    by?: IterateeType<Item>,
): unknown {
    const item = list[index] as Item;
    if (by === undefined) return item;
    if (typeof by === "function") return by(item, index, list);

    return (item as Record<PropertyKey, unknown> | null | undefined)?.[by];
}
