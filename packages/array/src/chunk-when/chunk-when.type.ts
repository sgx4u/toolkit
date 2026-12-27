export type ChunkWhenArgumentsType<Item> = {
    /** Items to split. The array is not mutated. */
    array: readonly Item[];
    /**
     * Reports whether a new group starts at `current`. It gets two neighbours
     * and runs once for each pair, from left to right. A truthy result counts.
     */
    shouldSplit: (pair: ChunkWhenPairType<Item>) => unknown;
};

/** Two neighbouring items of the array. */
export type ChunkWhenPairType<Item> = {
    /** The item just before `current`. */
    previous: Item;
    /** The item that starts a new group when the result is truthy. */
    current: Item;
};
