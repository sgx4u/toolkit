import type { IterateeType } from "../types/iteratee.type.js";

export type GetExtentArgumentsType<Item> = {
    /** Items to search. */
    array: readonly Item[];
    /**
     * A property key or a function `(item, index, array) => number` that reads
     * the number to compare from an item.
     *
     * @defaultValue The item.
     */
    by?: IterateeType<Item, number>;
};

/** The first smallest and the first largest item. */
export type ExtentType<Item> = {
    /** The first smallest item. */
    min: Item;
    /** The first largest item. */
    max: Item;
};
