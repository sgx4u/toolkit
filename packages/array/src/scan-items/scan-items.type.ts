export type ScanItemsArgumentsType<Item, Result> = {
    /** Items to scan, left to right. The array is not mutated. */
    array: readonly Item[];
    /**
     * Combines the accumulator with one item. The result of each call is the
     * accumulator of the next call and one item of the returned array.
     */
    reducer: (
        accumulator: Result,
        item: Item,
        index: number,
        array: readonly Item[],
    ) => Result;
    /** The accumulator for the first item. It is not in the result. */
    initial: Result;
};
