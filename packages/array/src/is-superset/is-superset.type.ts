import type { EqualsType } from "../types/equals.type.js";

export type IsSupersetArgumentsType<Item> = {
    /** The candidate superset. */
    array: readonly Item[];
    /** Items that must all appear in `array`. */
    of: readonly Item[];
    /**
     * Equality for a member of `of` and an item. An invalid value makes the result `false`.
     * @defaultValue SameValueZero
     */
    equals?: EqualsType<Item>;
};
