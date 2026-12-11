import type { EqualsType } from "../types/equals.type.js";
import type { IterateeType } from "../types/iteratee.type.js";

export type GetDifferenceArgumentsType<Item> = {
    /** Items that may be kept. */
    array: readonly Item[];
    /** Arrays of items to exclude. */
    others: readonly (readonly Item[])[];
    /**
     * When set, exclusion uses SameValueZero on this key. `equals` is not used.
     */
    by?: IterateeType<Item>;
    /**
     * Equality used when `by` is omitted.
     * @defaultValue SameValueZero
     */
    equals?: EqualsType<Item>;
};
