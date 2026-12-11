export type UnzipWithArgumentsType<Result> = {
    /**
     * Rows to turn into columns.
     *
     * A slot that is not an array counts as an empty row.
     */
    array: readonly unknown[];

    /**
     * Called with one column and its index.
     *
     * A short row contributes `undefined` for each missing cell.
     */
    combine: (items: unknown[], index: number) => Result;
};
