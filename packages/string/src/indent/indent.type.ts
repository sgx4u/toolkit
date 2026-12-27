export type IndentArgumentsType = {
    /** The text to indent. */
    text: string;
    /**
     * How many times to repeat `character`. `NaN` and a negative count are
     * `0`, and a fraction is cut to a whole number. The prefixes added to
     * all lines together are at most 1,000,000 code units.
     *
     * @defaultValue 1
     */
    count?: number;
    /**
     * The indent character, or a short string repeated `count` times.
     *
     * @defaultValue `" "`
     */
    character?: string;
};
