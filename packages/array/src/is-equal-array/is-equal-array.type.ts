import type { EqualsType } from "../types/equals.type.js";

export type IsEqualArrayArgumentsType<Item> = {
    /** The first array. */
    first: readonly Item[];
    /** The second array. */
    second: readonly Item[];
    /**
     * Compares the items at the same index, `left` from `first` and `right`
     * from `second`.
     *
     * @defaultValue SameValueZero
     */
    equals?: EqualsType<Item>;
};
