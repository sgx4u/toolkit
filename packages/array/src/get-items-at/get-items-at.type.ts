export type GetItemsAtArgumentsType<Item> = {
    /** The items to read from. */
    array: readonly Item[];
    /**
     * Positions to read, in the order to return them. A negative index counts
     * from the end. An out-of-range or fractional index is skipped, and a
     * duplicate is kept.
     */
    indexes: readonly number[];
};
