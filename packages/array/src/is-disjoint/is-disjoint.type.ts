import type { EqualsType } from "../types/equals.type.js";

export type IsDisjointArgumentsType<Item> = {
    /** The first array. */
    first: readonly Item[];
    /** The second array. */
    second: readonly Item[];
    /**
     * Equality for an item from each array. An invalid value makes the result `false`.
     * @defaultValue SameValueZero
     */
    equals?: EqualsType<Item>;
};
