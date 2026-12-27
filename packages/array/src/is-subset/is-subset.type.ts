import type { EqualsType } from "../types/equals.type.js";

export type IsSubsetArgumentsType<Item> = {
    /** Items that must all appear in `of`. */
    array: readonly Item[];
    /** The candidate superset. */
    of: readonly Item[];
    /**
     * Equality for an item of `array`, as `left`, and an item of `of`.
     *
     * @defaultValue SameValueZero
     */
    equals?: EqualsType<Item>;
};
