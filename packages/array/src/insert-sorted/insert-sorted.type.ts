import type { SortedSearchOptionsType } from "../types/sort.type.js";

export type InsertSortedArgumentsType<Item> = SortedSearchOptionsType<Item> & {
    /**
     * A sorted array, in the order `direction`, `nulls`, `locale`, `numeric`
     * and `sensitivity` describe.
     */
    array: readonly Item[];
    /** The value to insert. Its key is read the same way as each item's key. */
    value: Item;
};
