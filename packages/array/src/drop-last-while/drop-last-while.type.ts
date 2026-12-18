import type { PredicateType } from "../types/iteratee.type.js";

export type DropLastWhileArgumentsType<Item> = {
    /** Items to drop the trailing run from. */
    array: readonly Item[];
    /**
     * Reports whether an item belongs to the trailing run. It is called with
     * the item, its index and the array, starting at the last item. The first
     * item that fails ends the run, and `predicate` is not called after it. A
     * truthy result counts.
     */
    predicate: PredicateType<Item>;
};
