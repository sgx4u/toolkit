export type PadArrayStartArgumentsType<Item> = {
    /** Items to pad. */
    array: readonly Item[];
    /**
     * Length of the result, an integer. An array that is already this long or
     * longer is copied unchanged. At most 1,000,000 items are added; the limit
     * counts the items added, not the length of the result.
     */
    length: number;
    /**
     * Value added at the start until `length` is reached. Every added slot
     * holds the same reference.
     */
    value: Item;
};
