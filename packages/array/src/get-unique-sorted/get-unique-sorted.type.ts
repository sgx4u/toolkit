import type { IterateeType } from "../types/iteratee.type.js";

export type GetUniqueSortedArgumentsType<Item> = {
    /** An array that is already sorted by the same key. */
    array: readonly Item[];
    /**
     * Property key or function. Adjacent results are compared with
     * SameValueZero.
     *
     * @defaultValue The item.
     */
    by?: IterateeType<Item>;
};
