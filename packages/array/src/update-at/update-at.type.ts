export type UpdateAtArgumentsType<Item> = {
    /** Items to update one of. It is not mutated. */
    array: readonly Item[];
    /** Index to update, an integer. A negative index counts from the end. */
    index: number;
    /**
     * The next item, or a function of the current item and its position that
     * returns it. A function is always called, so a function cannot be stored.
     */
    updater: Item | ((item: Item, index: number) => Item);
};
