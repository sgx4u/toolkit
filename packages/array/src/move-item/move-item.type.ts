export type MoveItemArgumentsType<Item> = {
    /** Items to move one of. It is not mutated. */
    array: readonly Item[];
    /** Index of the item to move, an integer. A negative index counts from the end. */
    from: number;
    /** Index the item has in the result, an integer. A negative index counts from the end. */
    to: number;
};
