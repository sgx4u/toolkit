import type { IterateeType } from "../types/iteratee.type.js";

export type GroupByKeysArgumentsType<Item> = {
    /** Items to group. */
    array: readonly Item[];
    /**
     * One property key or function per nesting level, from the outside inward.
     */
    keys: readonly IterateeType<Item>[];
};
