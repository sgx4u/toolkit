export type GetCombinationsArgumentsType<Item> = {
    /** Items to choose from. */
    array: readonly Item[];
    /** How many items are in each combination, a non-negative integer. */
    size: number;
};
