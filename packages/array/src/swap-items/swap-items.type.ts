export type SwapItemsArgumentsType<Item> = {
    /** Items to swap two of. It is not mutated. */
    array: readonly Item[];
    /** First index, an integer. A negative index counts from the end. */
    firstIndex: number;
    /** Second index, an integer. A negative index counts from the end. */
    secondIndex: number;
};
