import type { PredicateType } from "../types/iteratee.type.js";

export type TakeLastWhileArgumentsType<Item> = {
    /** Items to take the trailing run from. */
    array: readonly Item[];
    /** Reports whether an item belongs to the trailing run, checked from the end. The first item that fails ends it. A truthy result counts. */
    predicate: PredicateType<Item>;
};
