import type { PredicateType } from "../types/iteratee.type.js";

export type DropWhileArgumentsType<Item> = {
    /** Items to drop the leading run from. */
    array: readonly Item[];
    /**
     * Reports whether an item belongs to the leading run. It is called with the
     * item, its index and the array. The first item that fails ends the run and
     * starts the result, and `predicate` is not called after it. A truthy
     * result counts.
     */
    predicate: PredicateType<Item>;
};
