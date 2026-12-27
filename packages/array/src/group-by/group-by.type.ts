import type { IterateeType } from "../types/iteratee.type.js";

export type GroupByArgumentsType<Item> = {
    /** Items to group. */
    array: readonly Item[];
    /** Property key or function that chooses the group of an item. */
    by: IterateeType<Item>;
    /**
     * When `true`, the result is a `Map` keyed by the original `by` results.
     * Otherwise it is a record keyed by `String` of those results.
     *
     * @defaultValue `false`
     */
    asMap?: boolean;
};
