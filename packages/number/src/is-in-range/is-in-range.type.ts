export type IsInRangeArgumentsType = {
    /** The number to test. */
    value: number;
    /** The smallest number in the range. */
    lower: number;
    /** The largest number in the range. */
    upper: number;
    /**
     * Whether `upper` itself is in the range.
     *
     * @defaultValue `true`
     */
    includeUpper?: boolean;
};
