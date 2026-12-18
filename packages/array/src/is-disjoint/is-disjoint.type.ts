import type { EqualsType } from "../types/equals.type.js";

export type IsDisjointArgumentsType<Item> = {
    /** The first array. */
    first: readonly Item[];
    /** The second array. */
    second: readonly Item[];
    /**
     * Equality for an item of `first`, as `left`, and an item of `second`.
     *
     * @defaultValue SameValueZero
     */
    equals?: EqualsType<Item>;
};
