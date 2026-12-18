import type { PredicateType } from "../types/iteratee.type.js";

export type FindIndexesArgumentsType<Item> = {
    /** The items to scan. */
    array: readonly Item[];
    /** Called as `predicate(item, index, array)`; a truthy result keeps the index. */
    predicate: PredicateType<Item>;
};
