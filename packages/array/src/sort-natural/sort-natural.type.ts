import type { IterateeType } from "../types/iteratee.type.js";
import type { SortOptionsType } from "../types/sort.type.js";

export type SortNaturalArgumentsType<Item> = Omit<
    SortOptionsType,
    "numeric"
> & {
    /** Items to sort. The array is not mutated. */
    array: readonly Item[];
    /**
     * Property key or function that produces the key. Omit it to sort the items
     * themselves.
     *
     * @defaultValue The item.
     */
    by?: IterateeType<Item>;
};
