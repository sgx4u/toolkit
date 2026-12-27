import type { SortKeyType, SortOptionsType } from "../types/sort.type.js";

export type GetTopItemsArgumentsType<Item> = Omit<
    SortOptionsType,
    "direction"
> & {
    /** Items to choose from. The array is not mutated. */
    array: readonly Item[];
    /**
     * Sort keys, applied from left to right: a later key only breaks a tie. An
     * empty list keeps the original order. A key given as an object overrides
     * the call-level options for itself.
     */
    keys: readonly SortKeyType<Item>[];
    /**
     * How many items to return. A count at or above the length of `array`
     * returns every item, sorted by the keys.
     */
    count: number;
    /**
     * Which end of the order is the top. `"descending"` gives the highest
     * values first, `"ascending"` the lowest. It applies to every key that does
     * not set its own direction.
     *
     * @defaultValue `"descending"`
     */
    direction?: SortOptionsType["direction"];
};
