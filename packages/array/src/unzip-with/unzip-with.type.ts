export type UnzipWithArgumentsType<Item, Result> = {
    /** Rows to turn into columns. */
    rows: readonly (readonly Item[])[];
    /**
     * Called once per column with the column as one array and its index. A
     * short row leaves `undefined` in its missing cells.
     */
    combine: (items: (Item | undefined)[], index: number) => Result;
};
