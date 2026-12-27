export type JoinItemsArgumentsType<Item> = {
    /** The items to format and join. */
    array: readonly Item[];
    /**
     * Text between items, except before the last item when `lastSeparator` is
     * set.
     *
     * @defaultValue `", "`
     */
    separator?: string;
    /**
     * Text before the last item. Two items use only this value.
     *
     * @defaultValue The `separator`.
     */
    lastSeparator?: string;
    /**
     * Turns one item into text, given the item and its index.
     *
     * @defaultValue `String`
     */
    format?: (item: Item, index: number) => string;
};
