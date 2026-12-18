export type RotateItemsArgumentsType<Item> = {
    /** Items to rotate. */
    array: readonly Item[];
    /**
     * How far to rotate, an integer. A positive `steps` moves items toward the
     * end, a negative `steps` toward the start. Taken modulo the length.
     */
    steps: number;
};
