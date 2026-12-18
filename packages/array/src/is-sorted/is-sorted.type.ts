import type { SortKeyType, SortOptionsType } from "../types/sort.type.js";

export type IsSortedArgumentsType<Item> = SortOptionsType & {
    /** Items to check. An empty array and a one-item array are sorted. */
    array: readonly Item[];
    /**
     * Sort keys from left to right, as `sortBy` takes them. A later key only
     * breaks a tie. Omit them to compare the items themselves.
     *
     * @defaultValue The item.
     */
    keys?: readonly SortKeyType<Item>[];
};
