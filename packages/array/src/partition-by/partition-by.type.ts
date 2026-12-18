import type { PredicateType } from "../types/iteratee.type.js";

export type PartitionByArgumentsType<Item> = {
    /** Items to place into the first array whose predicate accepts them. */
    array: readonly Item[];
    /**
     * Predicates, tried from first to last, each called with the item, its
     * index and the array. An item goes to the array of the first one that
     * accepts it. A truthy result counts.
     */
    predicates: readonly PredicateType<Item>[];
};
