import type { SortKeyType, SortOptionsType } from "../types/sort.type.js";

export type SortByArgumentsType<Item> = SortOptionsType & {
    /** Items to sort. The array is not mutated. */
    array: readonly Item[];
    /**
     * Sort keys, applied from left to right: a later key only breaks a tie. An
     * empty list keeps the original order. A key given as an object overrides
     * the call-level options for itself.
     */
    keys: readonly SortKeyType<Item>[];
};
