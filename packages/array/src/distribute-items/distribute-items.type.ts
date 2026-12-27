import type { IterateeType } from "../types/iteratee.type.js";

export type DistributeItemsArgumentsType<Item> = {
    /** Items to place into groups. The array is not mutated. */
    array: readonly Item[];
    /**
     * How many groups to return, a positive integer. The result always holds
     * this many arrays, some of which can be empty.
     */
    groupCount: number;
    /**
     * A property key, or a function of the item, its index and the array, that
     * reads the weight of an item.
     *
     * @defaultValue Every item weighs 1.
     */
    weight?: IterateeType<Item, number>;
};
