import type { IterateeType } from "../types/iteratee.type.js";
import type { UniqueKeepType } from "../get-unique-items/get-unique-items.type.js";

export type GetUniqueItemsByArgumentsType<Item> = {
    /** Items to scan from left to right. */
    array: readonly Item[];
    /** Property key or function. Two items match when their results are SameValueZero equal. */
    by: IterateeType<Item>;
    /**
     * Which occurrence of a repeated key to keep. `"last"` keeps the later
     * item, at the position of that later item.
     *
     * @defaultValue `"first"`
     */
    keep?: UniqueKeepType;
};
