import type { EqualsType } from "../types/equals.type.js";

export type IsSupersetArgumentsType<Item> = {
    /** The candidate superset. */
    array: readonly Item[];
    /** Items that must all appear in `array`. */
    of: readonly Item[];
    /**
     * Equality for an item of `array`, as `left`, and an item of `of`.
     *
     * @defaultValue SameValueZero
     */
    equals?: EqualsType<Item>;
};
