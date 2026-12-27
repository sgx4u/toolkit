import type { PredicateType } from "../types/iteratee.type.js";

export type TakeWhileArgumentsType<Item> = {
    /** Items to take the leading run from. */
    array: readonly Item[];
    /** Reports whether an item belongs to the leading run. The first item that fails ends it. A truthy result counts. */
    predicate: PredicateType<Item>;
};
