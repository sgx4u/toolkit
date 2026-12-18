export type CycleItemsArgumentsType<Item> = {
    /** Items to take from, again from the start after the last one. */
    array: readonly Item[];
    /**
     * How many items to take, a non-negative integer. Can be larger than the
     * array. At most 1,000,000.
     */
    count: number;
};
