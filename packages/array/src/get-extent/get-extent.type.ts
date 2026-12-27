import type { ComparableType, IterateeType } from "../types/iteratee.type.js";

export type GetExtentArgumentsType<Item> = {
    /** Items to search. */
    array: readonly Item[];
    /**
     * Property key or function `(item, index, array) => value` that reads the
     * number, bigint, string or date to compare from an item. Every item gives
     * the same kind of value; one with `null` or `undefined` is skipped.
     *
     * @defaultValue The item.
     */
    by?: IterateeType<Item, ComparableType>;
};

/** The first smallest and the first largest item. */
export type ExtentType<Item> = {
    /** The first smallest item. */
    min: Item;
    /** The first largest item. */
    max: Item;
};
