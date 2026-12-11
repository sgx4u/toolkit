import type { EqualsType } from "../types/equals.type.js";
import type { IterateeType } from "../types/iteratee.type.js";

export type GetSymmetricDifferenceArgumentsType<Item> = {
    /** Arrays whose presence is counted once per array. */
    arrays: readonly (readonly Item[])[];
    /**
     * When set, presence uses SameValueZero on this key. `equals` is not used.
     */
    by?: IterateeType<Item>;
    /**
     * Equality used when `by` is omitted.
     * @defaultValue SameValueZero
     */
    equals?: EqualsType<Item>;
};
