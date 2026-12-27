import type { EqualsType } from "../types/equals.type.js";

export type IsPermutationOfArgumentsType<Item> = {
    /** Items to compare, in any order. */
    first: readonly Item[];
    /**
     * The other items. Every item must match one item of `first`, and the other
     * way round.
     */
    second: readonly Item[];
    /**
     * Equality for an item of `first`, as `left`, and an item of `second`.
     *
     * @defaultValue SameValueZero
     */
    equals?: EqualsType<Item>;
};
