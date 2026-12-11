import type { EqualsType } from "../types/equals.type.js";
import type { IterateeType } from "../types/iteratee.type.js";

export type IsUniqueArgumentsType<Item> = {
    /** Items to scan for a repeated value. */
    array: readonly Item[];
    /**
     * When set, uniqueness uses SameValueZero on this key. `equals` is not used.
     */
    by?: IterateeType<Item>;
    /**
     * Equality used when `by` is omitted. An invalid value makes the result `false`.
     * @defaultValue SameValueZero
     */
    equals?: EqualsType<Item>;
};
