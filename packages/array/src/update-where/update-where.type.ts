import type { PredicateType } from "../types/iteratee.type.js";

export type UpdateWhereArgumentsType<Item> = {
    /** Items to update. It is not mutated. */
    array: readonly Item[];
    /** Selects the items to update. It receives the item, its index and the array. */
    predicate: PredicateType<Item>;
    /**
     * Returns the replacement for a matching item, given the item and its
     * index. It is always a function, never a stored value.
     */
    updater: (item: Item, index: number) => Item;
    /**
     * When true, every match is updated. Otherwise only the first match is.
     *
     * @defaultValue `false`
     */
    all?: boolean;
};
