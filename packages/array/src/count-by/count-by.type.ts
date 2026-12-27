import type { IterateeType } from "../types/iteratee.type.js";

export type CountByArgumentsType<Item> = {
    /** Items to count. */
    array: readonly Item[];
    /** Property key or function that chooses the bucket of an item. */
    by: IterateeType<Item>;
};
