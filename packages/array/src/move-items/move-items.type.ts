export type MoveItemsArgumentsType<Item> = {
    /** Items to move some of. It is not mutated. */
    array: readonly Item[];
    /**
     * Indexes of the items to move, integers in any order. A negative index
     * counts from the end. A repeated index counts once, and an index outside
     * the array is ignored.
     */
    indexes: readonly number[];
    /**
     * Index the first moved item has in the result, an integer. A negative
     * index counts from the end. When the block would pass the end, it sits at
     * the end.
     */
    to: number;
};
