import type { IterateeType } from "../types/iteratee.type.js";

export type ChunkByArgumentsType<Item> = {
    /** Items to split where the key changes. */
    array: readonly Item[];
    /**
     * Property key, or function of the item, its index and the array, that
     * gives each item's key. Consecutive items with equal keys stay in one
     * group. A dotted string is the property with that whole name, not a path.
     */
    by: IterateeType<Item>;
};
