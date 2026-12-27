import type { IterateeType } from "../types/iteratee.type.js";

export type SortByOrderArgumentsType<Item, Key = Item> = {
    /** Items to sort. The array is not mutated. */
    array: readonly Item[];
    /**
     * Keys in the order the result follows. When a key repeats, its first
     * place counts. A key that no item has is ignored.
     */
    order: readonly Key[];
    /**
     * Property key or function that reads the key of an item. Keys compare
     * with SameValueZero, as a `Map` does. A call can leave it out when the
     * items are the keys themselves; an object declared with this type sets it.
     *
     * @defaultValue The item.
     */
    by: IterateeType<Item, Key>;
    /**
     * Where the items go whose key is not in `order`.
     *
     * @defaultValue `"last"`
     */
    unlisted?: "first" | "last";
};
