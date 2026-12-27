export type SplitLinesArgumentsType = {
    /** The text to split into lines. */
    text: string;
    /**
     * Drop lines whose length is 0. A line of spaces is kept.
     *
     * @defaultValue false
     */
    omitEmpty?: boolean;
};
