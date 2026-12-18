import type { IterateeType } from "../types/iteratee.type.js";

export type GetMinArgumentsType<Item> = {
    /** Items to search. */
    array: readonly Item[];
    /**
     * Property key or function `(item, index, array) => number` that reads the
     * number to compare from an item.
     *
     * @defaultValue The item.
     */
    by?: IterateeType<Item, number>;
};
