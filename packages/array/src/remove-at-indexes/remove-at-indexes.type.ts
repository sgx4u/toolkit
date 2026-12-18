export type RemoveAtIndexesArgumentsType<Item> = {
    /** Items to remove from. It is not mutated. */
    array: readonly Item[];
    /**
     * Indexes to remove, each an integer. A negative index counts from the end.
     * Order and duplicates do not matter, and an index outside the array is
     * skipped.
     */
    indexes: readonly number[];
};
