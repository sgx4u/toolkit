import type { EqualsType } from "../types/equals.type.js";
import type { IterateeType } from "../types/iteratee.type.js";

export type FindDuplicateIndexesArgumentsType<Item> = {
    /** Items to scan from left to right. */
    array: readonly Item[];
    /**
     * When set, duplicates use this key under SameValueZero. `equals` is not
     * used.
     */
    by?: IterateeType<Item>;
    /**
     * Equality used when `by` is omitted. `left` is the item at the lower
     * index.
     *
     * @defaultValue SameValueZero
     */
    equals?: EqualsType<Item>;
};
