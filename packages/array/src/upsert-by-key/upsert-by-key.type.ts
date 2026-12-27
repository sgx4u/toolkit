import type { IterateeType } from "../types/iteratee.type.js";

export type UpsertByKeyArgumentsType<Item> = {
    /** Items to update. The array is not mutated. */
    array: readonly Item[];
    /** Incoming items, applied from left to right. */
    items: readonly Item[];
    /**
     * Property key or function that produces the key of an item. Keys compare
     * with SameValueZero. The first item with a key in the result is the one
     * that is replaced.
     */
    by: IterateeType<Item>;
    /**
     * Builds the replacement from the item already in the result (`existing`)
     * and the incoming item. Omit it to keep the incoming item.
     */
    merge?: (existing: Item, incoming: Item) => Item;
};
