import type { EqualsType } from "../types/equals.type.js";

export type GetLongestCommonSubsequenceArgumentsType<Item> = {
    /** The first sequence. Result items come from here. */
    first: readonly Item[];
    /** The second sequence. */
    second: readonly Item[];
    /**
     * Compares an item of `first` (as `left`) with an item of `second` (as
     * `right`).
     *
     * @defaultValue SameValueZero
     */
    equals?: EqualsType<Item>;
};
