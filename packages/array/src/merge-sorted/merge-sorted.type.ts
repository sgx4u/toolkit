import type { SortedSearchOptionsType } from "../types/sort.type.js";

export type MergeSortedArgumentsType<Item> = SortedSearchOptionsType<Item> & {
    /**
     * A sorted array. On a tie, its item comes before the item of `second`.
     * Both arrays must be sorted with the options below.
     */
    first: readonly Item[];
    /** A sorted array. */
    second: readonly Item[];
};
