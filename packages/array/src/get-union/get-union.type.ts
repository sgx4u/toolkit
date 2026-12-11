import type { EqualsType } from "../types/equals.type.js";
import type { IterateeType } from "../types/iteratee.type.js";

export type GetUnionArgumentsType<Item> = {
    /** Arrays to combine, from left to right. */
    arrays: readonly (readonly Item[])[];
    /**
     * When set, items are unique by this key under SameValueZero.
     * `equals` is not used.
     */
    by?: IterateeType<Item>;
    /**
     * Equality used when `by` is omitted.
     * @defaultValue SameValueZero
     */
    equals?: EqualsType<Item>;
};
