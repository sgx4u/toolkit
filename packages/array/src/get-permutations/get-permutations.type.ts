export type GetPermutationsArgumentsType<Item> = {
    /** Items to arrange. */
    array: readonly Item[];
    /**
     * How many items are in each permutation, a non-negative integer.
     *
     * @defaultValue The array length.
     */
    size?: number;
};
