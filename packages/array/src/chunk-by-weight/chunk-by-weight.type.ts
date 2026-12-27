import type { IterateeType } from "../types/iteratee.type.js";

export type ChunkByWeightArgumentsType<Item> = {
    /** Items to split. The array is not mutated. */
    array: readonly Item[];
    /**
     * A property key, or a function of the item, its index and the array, that
     * reads the weight of an item: its bytes, its tokens, its minutes. A weight
     * is a number of at least 0.
     */
    weight: IterateeType<Item, number>;
    /** The most weight one group may hold, a number above 0. */
    maximumWeight: number;
    /**
     * The most items one group may hold, a positive integer.
     *
     * @defaultValue No limit on the number of items.
     */
    maximumSize?: number;
};
