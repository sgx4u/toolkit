import type { EqualsType } from "../types/equals.type.js";

export type IsEqualArrayArgumentsType<Item> = {
    /** The first array. */
    first: readonly Item[];
    /** The second array. */
    second: readonly Item[];
    /**
     * Equality for items at the same index. An invalid value makes the result `false`.
     * @defaultValue SameValueZero
     */
    equals?: EqualsType<Item>;
};
