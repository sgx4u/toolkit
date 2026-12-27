import type { IterateeType } from "../types/iteratee.type.js";

export type SortTopologicallyArgumentsType<Item> = {
    /** Items to order. The array is not mutated. */
    array: readonly Item[];
    /**
     * Property key or function that produces the key of an item. Keys compare
     * with SameValueZero. When two items share a key, a dependency on that key
     * names the first of them.
     */
    by: IterateeType<Item>;
    /**
     * Keys the item depends on. It is called with the item, its index and the
     * array. A key that no item has is ignored.
     */
    dependsOn: (
        item: Item,
        index: number,
        array: readonly Item[],
    ) => readonly unknown[];
};

/**
 * The ordered items and the groups that depend on each other.
 */
export type SortTopologicallyResultType<Item> = {
    /**
     * Every item once. An item comes after the items it depends on, except
     * inside a cycle, where the group keeps input order.
     */
    sorted: Item[];
    /**
     * Strongly connected groups, including an item that depends on itself.
     * Each group keeps input order. Empty when there is no cycle.
     */
    cycles: Item[][];
};
