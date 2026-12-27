export type GroupLinkedItemsArgumentsType<Item> = {
    /** Items to group. */
    array: readonly Item[];
    /**
     * Returns the keys of an item. Two items that share a key are linked.
     *
     * `null` and `undefined` link nothing, so a missing email or phone can stay
     * in the list. Keys of different kinds are compared with each other, so add
     * a prefix when they could be equal by chance: `` `email:${email}` ``.
     */
    keys: (
        item: Item,
        index: number,
        array: readonly Item[],
    ) => readonly unknown[];
};
