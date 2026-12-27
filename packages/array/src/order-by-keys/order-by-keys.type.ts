import type { IterateeType } from "../types/iteratee.type.js";

export type OrderByKeysArgumentsType<Item, Key> = {
    /** Items to order. The array is not mutated. */
    array: readonly Item[];
    /**
     * Keys to look up, in the order of the result. A key with no item gives
     * `undefined` in that place. A repeated key repeats its item.
     */
    keys: readonly Key[];
    /**
     * Property key or function that reads the key of an item. Keys compare
     * with SameValueZero, as a `Map` does.
     */
    key: IterateeType<Item, Key>;
};
