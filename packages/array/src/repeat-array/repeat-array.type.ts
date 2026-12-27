export type RepeatArrayArgumentsType<Item> = {
    /** Items to repeat. */
    array: readonly Item[];
    /**
     * How many times to repeat the array, a non-negative integer. The result
     * holds at most 1,000,000 items.
     */
    times: number;
};
