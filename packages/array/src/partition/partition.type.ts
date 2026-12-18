import type { PredicateType } from "../types/iteratee.type.js";

export type PartitionArgumentsType<Item> = {
    /** Items to sort into two arrays. */
    array: readonly Item[];
    /**
     * Reports whether an item goes to the first array. It is called with the
     * item, its index and the array. A truthy result counts.
     */
    predicate: PredicateType<Item>;
};
