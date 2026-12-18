import type { EqualsType } from "../types/equals.type.js";
import type { IterateeType } from "../types/iteratee.type.js";

export type GetUnionArgumentsType<Item> = {
    /** Arrays to combine, from left to right. */
    arrays: readonly (readonly Item[])[];
    /**
     * Property key or function. When set, items are unique by this key under
     * SameValueZero, and `equals` is ignored.
     *
     * @defaultValue Items are compared with `equals`.
     */
    by?: IterateeType<Item>;
    /**
     * Equality used only when `by` is omitted. `left` is the item seen earlier.
     *
     * @defaultValue SameValueZero
     */
    equals?: EqualsType<Item>;
};
