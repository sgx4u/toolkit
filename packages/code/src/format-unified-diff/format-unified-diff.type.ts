export type FormatUnifiedDiffArgumentsType = {
    /** The text on the left of the comparison. */
    first: string;
    /** The text on the right of the comparison. */
    second: string;
    /**
     * Name written on the `---` line, as given.
     *
     * @defaultValue `"first"`
     */
    firstName?: string;
    /**
     * Name written on the `+++` line, as given.
     *
     * @defaultValue `"second"`
     */
    secondName?: string;
    /**
     * Unchanged lines kept around each change. `0` writes only the changed
     * lines. A fraction is cut to a whole number, and a negative number or
     * `NaN` counts as `0`.
     *
     * @defaultValue 3
     */
    contextLines?: number;
};
