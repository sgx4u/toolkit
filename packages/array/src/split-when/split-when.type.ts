import type { PredicateType } from "../types/iteratee.type.js";

export type SplitWhenArgumentsType<Item> = {
    /** Items to split. */
    array: readonly Item[];
    /** Reports whether an item starts the right side. The first item that matches starts it. A truthy result counts. */
    predicate: PredicateType<Item>;
};
