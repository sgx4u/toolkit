export type SplitAtArgumentsType<Item> = {
    /** Items to split. */
    array: readonly Item[];
    /**
     * Index where the right side starts, a number. A negative index counts from
     * the end, a fraction is truncated toward zero, and an index past either
     * end puts every item on one side.
     */
    index: number;
};
