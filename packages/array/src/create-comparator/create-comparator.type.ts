import type { SortKeyType, SortOptionsType } from "../types/sort.type.js";

export type CreateComparatorArgumentsType<Item> = SortOptionsType & {
    /**
     * Sort keys, applied from left to right: a later key only breaks a tie. A
     * key given as an object overrides the call-level options for itself.
     */
    keys: readonly SortKeyType<Item>[];
};
