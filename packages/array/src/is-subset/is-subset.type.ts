import type { EqualsType } from "../types/equals.type.js";

export type IsSubsetArgumentsType<Item> = {
    /** Items that must all appear in `of`. */
    array: readonly Item[];
    /** The candidate superset. */
    of: readonly Item[];
    /**
     * Equality for an item and a member of `of`. An invalid value makes the result `false`.
     * @defaultValue SameValueZero
     */
    equals?: EqualsType<Item>;
};
