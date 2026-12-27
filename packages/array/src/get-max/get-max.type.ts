import type { ComparableType, IterateeType } from "../types/iteratee.type.js";

export type GetMaxArgumentsType<Item> = {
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
