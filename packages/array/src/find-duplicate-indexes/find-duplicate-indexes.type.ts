import type { EqualsType } from "../types/equals.type.js";
import type { IterateeType } from "../types/iteratee.type.js";

export type FindDuplicateIndexesArgumentsType<Item> = {
    /** Items to scan from left to right. */
    array: readonly Item[];
    /**
     * When set, duplicates use SameValueZero on this key. `equals` is not used.
     */
    by?: IterateeType<Item>;
    /**
     * Equality used when `by` is omitted.
     * @defaultValue SameValueZero
     */
    equals?: EqualsType<Item>;
};
