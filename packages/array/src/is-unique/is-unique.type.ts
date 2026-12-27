import type { EqualsType } from "../types/equals.type.js";
import type { IterateeType } from "../types/iteratee.type.js";

export type IsUniqueArgumentsType<Item> = {
    /** Items to scan for a repeat. */
    array: readonly Item[];
    /**
     * When set, two items match when their results are SameValueZero equal, and
     * `equals` is not used.
     *
     * @defaultValue The item.
     */
    by?: IterateeType<Item>;
    /**
     * Equality for two items when `by` is omitted. `left` is the earlier item.
     * With a custom function, the scan compares every pair, so the cost grows
     * with the square of the length.
     *
     * @defaultValue SameValueZero
     */
    equals?: EqualsType<Item>;
};
