export type CountLinesArgumentsType = {
    /** The text whose lines are counted. */
    text: string;
    /**
     * Drop lines whose length is 0 before counting. A line of spaces is
     * kept.
     *
     * @defaultValue false
     */
    omitEmpty?: boolean;
};
