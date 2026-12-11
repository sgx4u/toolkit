import type { EqualsType } from "../types/equals.type.js";

export type IsSupersetArgumentsType<Item> = {
    /** The candidate superset. */
    array: readonly Item[];
    /** Items that must all appear in `array`. */
    of: readonly Item[];
    /**
     * Equality for an item and a member of `of`. An invalid value makes the result `false`.
     * @defaultValue SameValueZero
     */
    equals?: EqualsType<Item>;
};
