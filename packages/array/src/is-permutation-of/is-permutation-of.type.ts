import type { EqualsType } from "../types/equals.type.js";

export type IsPermutationOfArgumentsType<Item> = {
    /** Items to compare, in any order. */
    array: readonly Item[];
    /**
     * The other items. Multiplicity must match `array`.
     */
    other: readonly Item[];
    /**
     * Equality for two items. An invalid value makes the result `false`.
     * @defaultValue SameValueZero
     */
    equals?: EqualsType<Item>;
};
