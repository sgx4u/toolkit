import type { EqualsType } from "../types/equals.type.js";
import type { IterateeType } from "../types/iteratee.type.js";

export type GetIntersectionArgumentsType<Item> = {
    /** Arrays to compare. The result holds items of the first array. */
    arrays: readonly (readonly Item[])[];
    /**
     * When set, presence uses this key under SameValueZero. `equals` is not
     * used.
     */
    by?: IterateeType<Item>;
    /**
     * Equality used when `by` is omitted. `left` is the item of the earlier
     * array.
     *
     * @defaultValue SameValueZero
     */
    equals?: EqualsType<Item>;
};
